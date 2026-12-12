// Run from the repository root with a fresh output folder.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { chromium } from "playwright";

const dir = fileURLToPath(new URL(".", import.meta.url));
const output = resolve(process.argv[2] || "artifacts/game-qa/courier-" + Date.now());
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sources = {},
  outputs = {};
function read(name) {
  const data = readFileSync(resolve(dir, name));
  sources[name] = sha(data);
  return data;
}
const palette = JSON.parse(read("../../pip-v0.3/data/pip-palette.json"));
const original = read("../art-02/export/pip-specimen.glb");
assert.equal(sha(original), JSON.parse(read("../art-02/evidence/specimen-report.json")).hashes.glb);
for (const source of [
  "atlas.mjs",
  "sculpt.mjs",
  "studio.mjs",
  "capture.mjs",
  "../../../../package-lock.json",
  "../../../../src/game/render.ts",
  "../../../../src/game/sim.ts",
])
  read(source);
const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  cacheDir: "node_modules/.vite-pip",
  logLevel: "error",
  optimizeDeps: {
    include: [
      "zustand",
      "three/addons/utils/BufferGeometryUtils.js",
      "three",
      "three/addons/exporters/GLTFExporter.js",
      "three/addons/loaders/GLTFLoader.js",
    ],
  },
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const url = server.resolvedUrls.local[0] + "craft-test";
  await page.route(url, (r) =>
    r.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0">' }),
  );
  await page.goto(url);
  await page.exposeFunction("record", (file, str) => {
    assert.match(file, /^[\w-]+\.(png|glb)$/);
    assert.ok(!outputs[file]);
    const data = Buffer.from(str.split(",")[1], "base64");
    outputs[file] = sha(data);
    writeFileSync(join(output, file), data);
  });
  const result = await page.evaluate(
    async ({ palette, original }) => {
      const { review } = await import("/docs/preproduction/specimens/pip-craft/studio.mjs");
      return review(palette, original);
    },
    { palette, original: original.toString("base64") },
  );
  assert.deepEqual(errors, []);
  assert.equal(Object.keys(outputs).length, 60);
  assert.equal(new Set(Object.values(outputs)).size, 60);
  const report = { head, sources, outputs, browser: browser.version(), ...result };
  writeFileSync(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(output, result.triangles, result.bytes, result.contact, result.disposed);
} finally {
  await browser?.close();
  await server.close();
}
