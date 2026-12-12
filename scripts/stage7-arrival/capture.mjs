import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  clean,
  checkedInput,
  checkCameraEvidence,
  checkGateLogs,
  checkView,
  checkReplay,
  freezeHash,
  git,
  hash,
  pipHash,
  runtime,
  study,
  toolsBase,
} from "./checks.mjs";

const { values } = parseArgs({
  options: {
    game: { type: "string" },
    art: { type: "string" },
    out: { type: "string" },
    camera: { type: "string" },
    quick: { type: "boolean" },
  },
});
assert.ok(
  values.game && values.art && values.out,
  "usage: capture.mjs --game SIGNED --art STUDIES --out FRESH --camera FRESH_QA",
);
const game = resolve(values.game),
  art = resolve(values.art),
  out = resolve(values.out);
const here = dirname(fileURLToPath(import.meta.url));
const cameraDir = resolve(values.camera || join(out, "geometry"));
const source = join(art, "docs/preproduction/specimens");
const toolFiles = ["capture.mjs", "scene.mjs", "look.mjs", "checks.mjs"];
const artModules = [
  "field-study/forms.mjs",
  "field-study/paint.mjs",
  "meadow-pass/materials.mjs",
  "moss-study/landscape.mjs",
  "moss-study/atlas.mjs",
];
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const png = (data) => {
  assert.ok(data.startsWith("data:image/png;base64,"));
  return Buffer.from(data.split(",")[1], "base64");
};
const hashes = (root, names) =>
  Object.fromEntries(names.map((p) => [p, hash(readFileSync(join(root, p)))]));
const toolHashes = hashes(here, toolFiles);
clean(game, runtime);
clean(art, study);
assert.equal(git(art, "rev-parse", toolsBase), toolsBase);
assert.equal(
  git(art, "diff", "--name-only", runtime, toolsBase, "--", "src", "scripts", "package-lock.json"),
  "",
);
assert.equal(git(art, "rev-parse", runtime + "^{tree}"), git(game, "rev-parse", "HEAD^{tree}"));
const freezeFile = "docs/verification/m2-graybox-freeze.json";
const freeze = JSON.parse(checkedInput(game, freezeFile, freezeHash));
const moss = read(join(source, "moss-study/report.json"));
const meadow = read(join(source, "meadow-pass/report.json"));
const referenceMaps = {
  meadow: meadow.outputs["tile-meadow.png"],
  timber: meadow.outputs["tile-timber.png"],
  grain: meadow.outputs["tile-grain.png"],
  sod: moss.outputs["paint-sod.png"],
  bank: moss.outputs["paint-bank.png"],
  sky: moss.outputs["paint-horizon.png"],
};
const pipBytes = checkedInput(source, "pip-craft/pip-craft.glb", pipHash).toString("base64");
const orchardBytes = checkedInput(
  source,
  "moss-study/Orchard.glb",
  moss.outputs["Orchard.glb"],
).toString("base64");
const artFiles = [
  ...artModules,
  "pip-craft/pip-craft.glb",
  "pip-craft/report.json",
  "pip-craft/Pip.pdf",
  "moss-study/Orchard.glb",
  "moss-study/report.json",
  "meadow-pass/report.json",
];
const inputHashes = hashes(source, artFiles);
for (const file of artModules) {
  const key = relative(join(source, "moss-study"), join(source, file)).replaceAll("\\", "/");
  assert.equal(inputHashes[file], moss.hashes[key], "changed study input " + file);
}
assert.equal(
  inputHashes["pip-craft/report.json"],
  "d8763b2a25070abd71461d53d1e7ff60c402034d7d095733f184a1439929cebc",
);
assert.equal(
  inputHashes["pip-craft/Pip.pdf"],
  "8b295508748fbe71baa3d1c8993086e6e903c072e8da7c6dd7bc2c07a9d72a1d",
);
const gameFiles = git(
  game,
  "ls-files",
  "src/game",
  "src/components/game",
  "src/components/game-overlay.tsx",
  "src/styles.css",
  "src/routes/index.tsx",
  "src/routes/__root.tsx",
  "package-lock.json",
  "scripts/alpha-camera-check.mjs",
  freezeFile,
)
  .split("\n")
  .filter((f) => !f.includes(".test."));
const sourceHashes = hashes(game, gameFiles);
const fontCss = /href: "(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/.exec(
  readFileSync(join(game, "src/routes/__root.tsx"), "utf8"),
)?.[1];
assert.ok(fontCss, "signed font stylesheet missing");
const req = createRequire(join(game, "package.json"));
const importFromGame = (name) => import(pathToFileURL(req.resolve(name)));
const { chromium } = req("playwright");
const { createServer } = await importFromGame("vite");
const { default: tailwindcss } = await importFromGame("@tailwindcss/vite");
const deps = ["three", "react", "react-dom", "vite", "playwright", "@tailwindcss/vite"];
const lock = read(join(game, "package-lock.json"));
const versions = { node: process.version };
for (const p of deps) {
  const key = "node_modules/" + p;
  versions[p] = read(join(game, key, "package.json")).version;
  assert.equal(versions[p], lock.packages[key].version, p + " must use the signed lockfile");
}
mkdirSync(dirname(out), { recursive: true });
mkdirSync(out);
const report = {
  schema: "starstep/meadow-arrival/1",
  studyOnly: true,
  ownerDecision: "D8 open",
  runtime,
  tree: git(game, "rev-parse", "HEAD^{tree}"),
  toolsBase,
  artRevision: study,
  priorArtCapture: moss.head,
  capturedAt: new Date().toISOString(),
  versions,
  toolHashes,
  inputHashes,
  sourceHashes,
  outputs: {},
  runs: [],
  method:
    "Graybox uses the signed World. A reuses its terrain buffers, light rig, camera, simulation and UI. Fit is an independent flush-edge diagnostic. No material or device acceptance.",
  caveats: [
    "Static accepted Pip with the signed parent transform, including touchdown squash.",
    "Frame 0 is a posed rest fixture. Other ticks replay m2Entry plus released input at 60 Hz.",
    "Emulated touch over the signed keyboard replay. Software WebGL gives no hardware timing.",
    "The two unsupported M05 tree centers are omitted in the art variants. M03 has zero trunk-center margin.",
    "The post and first coin remain unchanged. Coin obstruction is sampled against the post and hero only.",
    "The summit crest moves above the frame at touchdown. The first terrace and M00 contact stay in frame.",
    "The closest patroller clips in portrait during its circuit. Check the per-profile patrol samples.",
    "M01 visibility uses a 55-point grid on the first terrace, plus eye review.",
  ],
};
function save(name, data) {
  assert.match(name, /^[a-zA-Z0-9_.-]+$/);
  assert.ok(!report.outputs[name], "duplicate capture");
  writeFileSync(join(out, name), data, { flag: "wx" });
  report.outputs[name] = hash(data);
}
const json = (o) => JSON.stringify(o, null, 2) + "\n";
process.chdir(game);
function gate(name, command, args) {
  const log = execFileSync(command, args, {
    cwd: game,
    encoding: "utf8",
    env: { ...process.env, STARSTEP_QA_SHA: runtime, STARSTEP_QA_DIR: cameraDir },
  });
  save(name + ".log", log);
  return log;
}
assert.match(
  gate("freeze", "npm", ["run", "freeze:graybox"]),
  /"freeze":"unchanged","courses":4,"legalReplays":14/,
);
if (!values.quick) {
  checkGateLogs(
    gate("course", "npm", ["run", "course:check"]),
    gate("asset", "npm", ["run", "asset:check"]),
    gate("focused", process.execPath, [
      "--experimental-strip-types",
      "--import",
      "./scripts/game-test-register.mjs",
      "--test",
      "src/game/graybox-freeze.test.ts",
      "src/game/m2-replay.test.ts",
    ]),
  );
  mkdirSync(dirname(cameraDir), { recursive: true });
  mkdirSync(cameraDir);
  console.log("Regenerating camera:m2 from", runtime);
  assert.ok(gate("camera", "npm", ["run", "camera:m2"]).includes(runtime));
  const evidence = ["summary.json", "m2-camera-hud.json", "crest-browser-summary.json"];
  checkCameraEvidence(...evidence.map((file) => read(join(cameraDir, file))));
  for (const name of evidence) save("GEOM-" + name, readFileSync(join(cameraDir, name)));
}
clean(game, runtime);

// Mount only the selected art recipes and study code as in-memory modules.
// All @/ imports, including the HUD, resolve into the clean signed checkout.
const virtual = join(game, "__arrival");
const modules = new Map([
  ...artModules.map((n) => [join(virtual, n), readFileSync(join(source, n), "utf8")]),
  ...["scene.mjs", "look.mjs"].map((n) => [join(virtual, n), readFileSync(join(here, n), "utf8")]),
]);
const server = await createServer({
  root: game,
  configFile: false,
  publicDir: false,
  cacheDir: "node_modules/.vite-mr-arrival",
  logLevel: "error",
  resolve: { alias: { "@": join(game, "src") } },
  plugins: [
    tailwindcss(),
    {
      name: "signed-arrival",
      enforce: "pre",
      resolveId(id, from) {
        const candidate = id.startsWith("/__arrival/")
          ? join(game, id)
          : from && id.startsWith(".")
            ? resolve(dirname(from), id)
            : id;
        if (modules.has(candidate)) return candidate;
      },
      load(id) {
        return modules.get(id);
      },
      configureServer(s) {
        s.middlewares.use("/arrival", (_, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
        <link rel="icon" href="data:,"><link rel="stylesheet" href="${fontCss.replaceAll("&", "&amp;")}"><body><main class="game-root relative h-dvh w-full overflow-hidden bg-keep-sky text-keep-ink">
        <canvas class="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabindex="-1"></canvas><div id="overlay"></div></main></body></html>`);
        });
      },
    },
  ],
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
try {
  await server.listen();
  const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args,
  });
  report.browser = { chromium: browser.version(), args };
  // An independent browser builds the same view with the signed QA tool
  // alone. No overlay or presentation module is imported on this page.
  const { mountCameraFixture } = await importFromGame("./scripts/alpha-camera-check.mjs");
  const native = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await mountCameraFixture(native, server.resolvedUrls.local[0].replace(/\/$/, ""));
  const baseline = await native.evaluate(() => {
    const qa = window.__camQa;
    qa.resize(1920, 1080);
    qa.pose({ course: "meadow", pos: { x: 0, y: 0.58, z: 18 } });
    // pose() steps one tick into the signed landing squash. Let only
    // the renderer settle to a standing pose without advancing the Sim.
    qa.world.sync(qa.sim, 1);
    qa.world.render(qa.sim);
    const data = qa.canvas.toDataURL();
    qa.dispose();
    return data;
  });
  await browser.close();
  report.independentBaseline = hash(png(baseline));
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args,
  });
  const sizes = [
    ["desktop", 1920, 1080],
    ["portrait", 390, 844],
    ["landscape", 844, 390],
  ];
  for (const [label, width, height] of sizes.slice(0, values.quick ? 1 : 3)) {
    const touch = label !== "desktop";
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: touch ? 2 : 1,
      hasTouch: touch,
      isMobile: touch,
    });
    const errors = [];
    const fonts = [];
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
      if (r.url() === fontCss || r.url().startsWith("https://fonts.gstatic.com/")) {
        fonts.push(
          r
            .body()
            .then((bytes) => [r.url(), hash(bytes)])
            .catch((e) => {
              errors.push(e.message);
              return [r.url(), null];
            }),
        );
      }
    });
    await page.goto(server.resolvedUrls.local[0] + "arrival");
    const { paint, entry, ...run } = await page.evaluate(
      async (data) => {
        const { mount } = await import("/__arrival/scene.mjs");
        return mount(data);
      },
      { pipBytes, orchardBytes, freeze, referenceMaps },
    );
    run.label = label;
    run.errors = errors;
    run.frames = [];
    assert.deepEqual(run.profile.viewport, [width, height]);
    assert.equal(run.profile.touch, touch);
    assert.deepEqual(run.profile.shadowMap, touch ? [1024, 1024] : [2048, 2048]);
    assert.equal(run.profile.ratio, touch ? 1.35 : 1);
    assert.equal(run.profile.antialias, !touch);
    const maps = Object.fromEntries(Object.entries(paint).map(([k, v]) => [k, hash(png(v))]));
    if (!touch) {
      assert.deepEqual(maps, referenceMaps, "archived paint recipe drift");
      report.paintHashes = maps;
      save(
        "ART-MR-V01-entry-inputs.json",
        json({ manifestVersion: 2, startSave: null, tickInputs: entry }),
      );
    } else {
      assert.deepEqual(maps, report.paintHashes);
      assert.equal(run.terrainHash, report.runs[0].terrainHash);
      assert.deepEqual(run.anchors, report.runs[0].anchors);
    }
    const ticks = values.quick ? [0, 305] : [0, 275, 305, 351, 365, 449, 547];
    for (const tick of ticks) {
      const shot = await page.evaluate((t) => window.arrival.pose(t), tick);
      const frame = { tick, ...shot, variants: {} };
      const group = touch ? "ART-MR-V07" : "ART-MR-V01";
      const prefix =
        group + "-61adf95-" + (touch ? label + "-" : "") + (tick ? "t" + tick : "rest");
      const modes = !touch && !tick ? ["graybox", "A", "fit"] : ["graybox", "A"];
      for (const mode of modes) {
        const {
          shared,
          variant,
          png: data,
        } = await page.evaluate((m) => window.arrival.capture(m), mode);
        if (frame.shared)
          assert.deepEqual(shared, frame.shared, "camera, lighting, anchors, HUD or player drift");
        else frame.shared = shared;
        const name = prefix + "-" + mode;
        variant.file = name + ".png";
        save(variant.file, png(data));
        if (!touch && !tick && mode === "graybox") {
          assert.equal(
            report.outputs[variant.file],
            report.independentBaseline,
            "signed camera fixture differs from graybox",
          );
        }
        if (mode === "fit") {
          const archived = moss.outputs["ART-MR-V01-rest-desktop-study.png"];
          report.historicalCheck = {
            archived,
            identical: archived === report.outputs[variant.file],
          };
        }
        if (mode !== "fit") {
          variant.hudFile = name + "-HUD.png";
          save(variant.hudFile, await page.screenshot({ scale: "css", animations: "disabled" }));
        }
        frame.variants[mode] = variant;
      }
      const after = await page.evaluate(() => window.arrival.capture("graybox"));
      frame.roundTrip = hash(png(after.png)) === report.outputs[frame.variants.graybox.file];
      assert.deepEqual(after.shared, frame.shared);
      checkView(frame, run.profile);
      if (tick === 449) {
        for (const v of Object.values(frame.variants))
          assert.ok(
            label === "portrait" ? v.critter.left >= width : v.critter.inside,
            "unexpected patrol exit",
          );
      }
      console.log(
        prefix,
        frame.variants.A.terrace,
        frame.variants.A.calls,
        frame.variants.A.triangles,
      );
      run.frames.push(frame);
    }
    run.replay = await page.evaluate(() => window.arrival.patrol());
    checkReplay(run.replay);
    if (touch) assert.equal(run.replay.stateHash, report.runs[0].replay.stateHash);
    const { samples, inside, firstCrop, firstReturn } = run.replay.patrol;
    assert.deepEqual(
      [samples, inside, firstCrop, firstReturn],
      label === "portrait" ? [375, 179, 351, 547] : [375, 375, null, null],
      "patrol framing changed",
    );
    run.disposed = await page.evaluate(() => window.arrival.finish());
    run.fontHashes = Object.fromEntries(await Promise.all(fonts));
    assert.ok(
      run.fontHashes[fontCss] && Object.keys(run.fontHashes).length >= 3,
      "font capture incomplete",
    );
    if (touch) assert.deepEqual(run.fontHashes, report.runs[0].fontHashes);
    await page.close();
    assert.deepEqual(errors, []);
    report.runs.push(run);
    console.log(label, run.replay.patrol);
  }
  clean(game, runtime);
  clean(art, study);
  assert.deepEqual(toolHashes, hashes(here, toolFiles));
  assert.deepEqual(inputHashes, hashes(source, artFiles));
  assert.deepEqual(sourceHashes, hashes(game, gameFiles));
  report.quick = !!values.quick;
  report.cleanAtExit = true;
  writeFileSync(join(out, "manifest.json"), json(report), { flag: "wx" });
} finally {
  await browser?.close();
  await server.close();
}
