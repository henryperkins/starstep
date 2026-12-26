// Offline browser proof. This does not mount a running game or expose an import route.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { build } from "vite";
import { chromium } from "playwright";
import { fixture, specifications } from "./fixtures.mjs";
import { controls, makeControl } from "./controls.mjs";
import { invalid } from "./invalid-fixtures.mjs";
import { inspectGlbContract } from "./glb.mjs";
import { repo, freezePath } from "./catalog.mjs";
import { digest, repositoryFile } from "./manifest.mjs";
import { contract } from "../build-proof.mjs";

const client = fileURLToPath(new URL("./engine-client.mjs", import.meta.url));

export async function probe(options = {}) {
  assert.deepEqual(options, {}, "Only this integrated checkout can supply the renderer");
  const { identity, hero } = contract(repo);
  const actor = readFileSync(repositoryFile(repo, hero.path));
  assert.equal(digest(actor), hero.sha256);
  assert.equal(actor.byteLength, hero.bytes);
  const freeze = readFileSync(repositoryFile(repo, freezePath), "utf8").replace(/\r\n/g, "\n");
  const meadow = JSON.parse(freeze).courses.find(({ level }) => level.id === "meadow").level;
  const spec = specifications(),
    files = { "missing.glb": { expectedFailure: "http" } },
    inputs = new Map();
  const set = (name, bytes, extra) => {
    inputs.set("/" + name, bytes);
    files[name] = { sha256: digest(bytes), bytes: bytes.length, ...extra };
  };
  for (const [name] of controls) {
    const bytes = makeControl(name),
      r = inspectGlbContract(bytes, spec);
    assert.ok(r.ok, JSON.stringify(r.findings));
    set(name + ".glb", bytes, { form: r.measurements.rootForm });
  }
  // Simulate receiving a different, otherwise valid binary for the requested file.
  set("changed.glb", inputs.get("/unweighted.glb"), {
    expectedFailure: "hash",
    expectedSha256: files["ancestor.glb"].sha256,
  });
  set("corrupt.glb", fixture().subarray(0, 26), { expectedFailure: "decode" });
  set("incomplete.glb", fixture({ edit: ({ json }) => json.animations.pop() }), {
    expectedFailure: "clips",
  });
  // Simulate a failed placement check after upload. Exercise the normal teardown path.
  set("floating-sole.glb", invalid.find(([name]) => name === "floating-sole")[2](), {
    expectedFailure: "place",
  });
  inputs.set("/assets/hero/pip.glb", actor);

  const buildResult = await build({
    configFile: false,
    root: repo,
    publicDir: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    resolve: { alias: { "@": join(repo, "src") }, dedupe: ["three"] },
    build: {
      write: false,
      target: "es2022",
      minify: false,
      lib: { entry: client, formats: ["iife"], name: "ImportTrial" },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const output = (Array.isArray(buildResult) ? buildResult[0] : buildResult).output;
  const chunks = output.filter(chunk => chunk.type === "chunk");
  for (const asset of output.filter(chunk => chunk.type === "asset")) {
    inputs.set("/" + asset.fileName, Buffer.from(asset.source));
  }
  assert.ok(chunks.length === 1 && chunks[0].code);
  const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args,
  });
  const origin = "https://proof.invalid",
    poses = [],
    errors = [];
  try {
    for (const [label, at, support] of [
      ["M00", [0, 0.58, 18], 0],
      ["M07", [-8, 2.08, 14], 7],
    ]) {
      const page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === "/")
          return route.fulfill({
            contentType: "text/html",
            body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>html,body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script src="/lab.js"></script>',
          });
        if (url.pathname === "/lab.js")
          return route.fulfill({ contentType: "text/javascript", body: chunks[0].code });
        const bytes = inputs.get(url.pathname);
        return bytes
          ? route.fulfill({ contentType: url.pathname.endsWith(".glb") ? "model/gltf-binary" : "application/octet-stream", body: bytes })
          : route.fulfill({ status: 404, body: "missing probe" });
      });
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error" && !msg.text().includes("404")) errors.push(msg.text());
      });
      await page.goto(origin);
      assert.deepEqual(errors, []);
      const pose = await page.evaluate((config) => globalThis.ImportTrial.runPose(config), {
        files,
        heroDigest: hero.sha256,
        required: spec.pipAsset.required_clips,
        solid: meadow.solids[support],
        at,
        support,
        label,
      });
      poses.push(pose);
      await page.close();
    }
    assert.deepEqual(errors, []);
    return {
      ok: true,
      productionCertified: false,
      scope:
        "Integrated renderer and production actor. Synthetic imports exercise failure and disposal. No certification.",
      identity,
      hero,
      freezeSha256: digest(freeze),
      clientSha256: digest(readFileSync(client)),
      bundleSha256: digest(chunks[0].code),
      browser: browser.version(),
      args,
      files,
      poses,
    };
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  parseArgs({ options: {} });
  console.log(JSON.stringify(await probe(), null, 2));
}
