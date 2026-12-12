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
import { pins, repo, verifyGame, freezePath } from "./catalog.mjs";
import { digest, repositoryFile } from "./manifest.mjs";

const artPath = "docs/preproduction/specimens/pip-craft/pip-craft.glb";
const client = fileURLToPath(new URL("./engine-client.mjs", import.meta.url));

export async function probe({ game = repo, art } = {}) {
  game = resolve(game);
  const hashes = verifyGame(game);
  assert.deepEqual(
    hashes.filter((x) => !x.verified),
    [],
    "The isolated renderer requires the signed game sources",
  );
  const freeze = readFileSync(repositoryFile(game, freezePath), "utf8").replace(/\r\n/g, "\n");
  assert.equal(digest(freeze), pins.required[freezePath]);
  const meadow = JSON.parse(freeze).courses.find((c) => c.id === "meadow");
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
  if (art) {
    const reference = readFileSync(repositoryFile(art, artPath));
    assert.equal(digest(reference), pins.references[artPath]);
    set("reference.glb", reference, { reference: true });
  }

  const buildResult = await build({
    configFile: false,
    root: repo,
    publicDir: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    resolve: { alias: { "@": join(game, "src") }, dedupe: ["three"] },
    build: {
      write: false,
      target: "es2022",
      minify: false,
      lib: { entry: client, formats: ["iife"], name: "ImportTrial" },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const chunks = (Array.isArray(buildResult) ? buildResult[0] : buildResult).output;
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
          ? route.fulfill({ contentType: "model/gltf-binary", body: bytes })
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
        "Isolated signed renderer. Diagnostic triangles animate. The optional approved proxy is static. No game adapter or hardware verdict.",
      game: pins.game,
      art: art ? pins.art : null,
      gameFilesVerified: hashes.length,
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
  const { values } = parseArgs({ options: { game: { type: "string" }, art: { type: "string" } } });
  console.log(JSON.stringify(await probe(values), null, 2));
}
