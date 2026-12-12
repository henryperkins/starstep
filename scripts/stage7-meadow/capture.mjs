// Offline capture, no modification of the app, art checkout or earlier study.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  clean,
  checkedInput,
  checkCameraEvidence,
  checkGateLogs,
  git,
  hash,
  freezeHash,
  pipHash,
  runtime,
  study,
  toolsBase,
} from "../stage7-arrival/checks.mjs";
import { compareTraces } from "./compare.mjs";
import { variants, group, sizes } from "./routes.mjs";

const { values: args } = parseArgs({
  options: {
    game: { type: "string" },
    art: { type: "string" },
    evidence: { type: "string" },
    gates: { type: "string" },
    out: { type: "string" },
    film: { type: "string" },
    quick: { type: "boolean" },
    profile: { type: "string" },
    route: { type: "string" },
  },
});
for (const name of ["game", "art", "evidence", "gates", "out", "film"])
  assert.ok(args[name], "Missing --" + name);
const game = resolve(args.game),
  art = resolve(args.art),
  previous = resolve(args.evidence),
  out = resolve(args.out),
  gates = resolve(args.gates),
  film = resolve(args.film);
const here = dirname(fileURLToPath(import.meta.url)),
  src = join(art, "docs/preproduction/specimens");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const json = (value) => JSON.stringify(value, null, 2) + "\n";
const toolFiles = [
  "capture.mjs",
  "gates.mjs",
  "reference.mjs",
  "compare.mjs",
  "routes.mjs",
  "scene.mjs",
  "sightlines.mjs",
  "variants.mjs",
  "../stage7-arrival/checks.mjs",
  "../stage7-arrival/look.mjs",
];
const recipes = [
  "field-study/forms.mjs",
  "field-study/paint.mjs",
  "meadow-pass/materials.mjs",
  "moss-study/landscape.mjs",
  "moss-study/atlas.mjs",
];
const digests = (dir, files) =>
  Object.fromEntries(files.map((p) => [p, hash(readFileSync(join(dir, p)))]));
const toolHashes = digests(here, toolFiles);
clean(game, runtime);
clean(art, study);
assert.equal(git(art, "rev-parse", runtime + "^{tree}"), git(game, "rev-parse", "HEAD^{tree}"));
assert.equal(
  git(art, "diff", "--name-only", runtime, toolsBase, "--", "src", "scripts", "package-lock.json"),
  "",
);
const arrival = read(join(previous, "Arrival/manifest.json"));
const catalog = read(join(previous, "Direction/Sources.json"));
assert.equal(catalog.revision, study);
assert.equal(catalog.runtime, runtime);
assert.equal(git(art, "ls-files").split("\n").length, catalog.counts.tracked);
assert.equal(Object.keys(catalog.files).length, catalog.counts.tracked);
assert.equal(catalog.counts.boards, 40);
for (const [file, record] of Object.entries(catalog.files)) checkedInput(art, file, record.sha256);
assert.equal(arrival.runtime, runtime);
assert.equal(arrival.artRevision, study);
assert.equal(arrival.toolHashes["look.mjs"], toolHashes["../stage7-arrival/look.mjs"]);
assert.equal(arrival.toolHashes["checks.mjs"], toolHashes["../stage7-arrival/checks.mjs"]);
const inputHashes = digests(src, Object.keys(arrival.inputHashes));
assert.deepEqual(inputHashes, arrival.inputHashes);
const sourceHashes = digests(game, Object.keys(arrival.sourceHashes));
assert.deepEqual(sourceHashes, arrival.sourceHashes);
const freeze = JSON.parse(
  checkedInput(game, "docs/verification/m2-graybox-freeze.json", freezeHash),
);
const pipBytes = checkedInput(src, "pip-craft/pip-craft.glb", pipHash).toString("base64");
const orchardBytes = checkedInput(
  src,
  "moss-study/Orchard.glb",
  read(join(src, "moss-study/report.json")).outputs["Orchard.glb"],
).toString("base64");
const parts = read(join(src, "pip-craft/report.json")).parts;
const coinHash = read(join(src, "meadow-pass/report.json")).outputs["tile-coin.png"];
const deps = createRequire(join(game, "package.json"));
const resolveGame = (name) => import(pathToFileURL(deps.resolve(name)));
const { chromium } = deps("playwright");
const { createServer } = await resolveGame("vite");
const { default: tailwindcss } = await resolveGame("@tailwindcss/vite");
const versions = { node: process.version },
  lock = read(join(game, "package-lock.json"));
for (const p of ["three", "react", "react-dom", "vite", "playwright", "@tailwindcss/vite"]) {
  versions[p] = read(join(game, "node_modules", p, "package.json")).version;
  assert.equal(versions[p], lock.packages["node_modules/" + p].version, p);
}
const checks = [
  "freeze.log",
  "course.log",
  "asset.log",
  "focused.log",
  "camera.log",
  "geometry/summary.json",
  "geometry/m2-camera-hud.json",
  "geometry/crest-browser-summary.json",
];
const logs = checks.map((p) => readFileSync(join(gates, p), "utf8"));
assert.match(logs[0], /"freeze":"unchanged","courses":4,"legalReplays":14/);
checkGateLogs(...logs.slice(1, 4));
assert.ok(logs[4].includes(runtime));
checkCameraEvidence(...logs.slice(5).map((s) => JSON.parse(s)));
const reference = JSON.parse(
  execFileSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--import",
      "./scripts/game-test-register.mjs",
      join(here, "reference.mjs"),
    ],
    { cwd: game, maxBuffer: 36000000 },
  ),
);
const fontDir = join(previous, "Materials/Device/assets");
const fonts = {};
for (const [i, family] of ["baloo2", "outfit"].entries()) {
  const sha = [
    "26fb4610d4bc976d2584ca15e66c11465dbc1f267a10dca668fcb3080dfe59c1",
    "6c18d579fd87c3776be068b762cbc83fde3acb543d49eabd3ade842eb987e887",
  ][i];
  fonts[family] = checkedInput(fontDir, family + ".woff2", sha);
}
const report = {
  schema: "starstep/meadow-routes/1",
  studyOnly: true,
  quick: !!(args.quick || args.route || args.profile),
  runtime,
  toolsBase,
  artRevision: study,
  capturedAt: new Date().toISOString(),
  versions,
  toolHashes,
  sourceHashes,
  inputHashes,
  paintHashes: { ...arrival.paintHashes, coin: coinHash },
  fontHashes: digests(fontDir, ["baloo2.woff2", "outfit.woff2"]),
  guide: {
    counts: catalog.counts,
    sha256: hash(readFileSync(join(previous, "Direction/Sources.json"))),
  },
  previousManifest: hash(readFileSync(join(previous, "Arrival/manifest.json"))),
  freezeHash,
  course: freeze.courses.find((c) => c.id === "meadow"),
  knownIssues: [
    "A is provisional. Software WebGL and keyboard input with emulated touch. No physical timing or touch-play claim.",
    "Static approved Pip on the signed root, including tilt, squash and run bob. No skeletal motion.",
    "The signed caps extend to 101.2% of support. MP03 stripe center is 0.06 units beyond the launch edge.",
    "The two unsupported trees appear only in trees. The summit trunk straddles the edge.",
    "The post is a visual trial at its original base. The rim uses the archived gold material. No alteration to red coins, pickup extents or anchors.",
    "Sightline counts are geometric samples, not recognition tests. A crest card intentionally covers play.",
  ],
  reference: {},
  outputs: {},
  runs: [],
};
function save(name, data) {
  assert.match(name, /^[a-zA-Z0-9_./-]+$/);
  assert.ok(!name.includes("..") && !report.outputs[name], "Duplicate output " + name);
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), data, { flag: "wx" });
  report.outputs[name] = hash(data);
}
mkdirSync(out);
mkdirSync(film);
for (const [i, name] of checks.entries()) save("checks/" + name, logs[i]);
for (const [key, { input, events, trace, summary }] of Object.entries(reference)) {
  save("replays/" + key + ".json", json(input));
  save("traces/" + key + ".json", json({ events, trace }));
  report.reference[key] = summary;
}
const virtual = join(game, "__meadow");
const modules = new Map([
  ...recipes.map((n) => [join(virtual, n), readFileSync(join(src, n), "utf8")]),
  ...["scene.mjs", "variants.mjs", "sightlines.mjs", "routes.mjs"].map((n) => [
    join(virtual, n),
    readFileSync(join(here, n), "utf8"),
  ]),
  [join(virtual, "look.mjs"), readFileSync(join(here, "../stage7-arrival/look.mjs"), "utf8")],
]);
process.chdir(game);
const server = await createServer({
  root: game,
  configFile: false,
  publicDir: false,
  cacheDir: "node_modules/.vite-mr-routes",
  logLevel: "error",
  resolve: { alias: { "@": join(game, "src") } },
  plugins: [
    tailwindcss(),
    {
      name: "signed-route-study",
      enforce: "pre",
      resolveId(id, from) {
        const path = id.startsWith("/__meadow/")
          ? join(game, id)
          : from && id.startsWith(".")
            ? resolve(dirname(from), id)
            : id;
        if (modules.has(path)) return path;
      },
      load(id) {
        return modules.get(id);
      },
      configureServer(s) {
        for (const [name, data] of Object.entries(fonts))
          s.middlewares.use("/" + name + ".woff2", (_, res) => {
            res.setHeader("Content-Type", "font/woff2");
            res.end(data);
          });
        s.middlewares.use("/study", (_, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
        <link rel="icon" href="data:,"><style>@font-face{font-family:"Baloo 2";font-weight:600 700;src:url("/baloo2.woff2")}@font-face{font-family:Outfit;font-weight:400 700;src:url("/outfit.woff2")}</style><body>
        <main class="game-root relative h-dvh w-full overflow-hidden bg-keep-sky text-keep-ink"><canvas class="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabindex="-1"></canvas><div id="overlay"></div></main></body></html>`);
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
  const flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args: flags,
  });
  report.browser = { chromium: browser.version(), flags };
  for (const label of args.profile ? [args.profile] : ["desktop", "portrait", "landscape"]) {
    const [width, height] = sizes[label],
      touch = label !== "desktop";
    const prior = arrival.runs.find((r) => r.label === label);
    for (const route of args.route
      ? [args.route]
      : ["hedge", "west", "summit", "timber", "miss", "coins"]) {
      const ref = reference[route];
      console.log("Starting", label, route, new Date().toISOString());
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: touch ? 2 : 1,
        hasTouch: touch,
        isMobile: touch,
      });
      const errors = [];
      page.on("pageerror", (e) => {
        console.error(e);
        errors.push(e.message);
      });
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      page.on("console", (m) => {
        if (m.type() === "error") {
          console.error(m.text());
          errors.push(m.text());
        }
      });
      await page.goto(server.resolvedUrls.local[0] + "study");
      const run = await page.evaluate(
        async (data) => (await import("/__meadow/scene.mjs")).mount(data),
        {
          label,
          route,
          replay: ref.input,
          parts,
          pipBytes,
          orchardBytes,
          freeze,
          maps: arrival.paintHashes,
          coinHash,
          quick: args.quick,
        },
      );
      Object.assign(run, { label, route, frames: [], errors });
      for (const [k, v] of Object.entries(run.settings))
        assert.deepEqual(v, prior.profile[k], "Profile drift " + k);
      assert.deepEqual(run.anchors, prior.anchors);
      assert.equal(run.terrainHash, prior.terrainHash, "Terrain drift");
      run.crossEngine = compareTraces(ref.states, run.reference);
      const browserReference = run.reference;
      delete run.reference;
      assert.equal(run.controlHash, hash(browserReference.join("\n")));
      if (!report.browserReference) report.browserReference = {};
      if (report.browserReference[route])
        assert.equal(
          run.controlHash,
          report.browserReference[route],
          "Profile-dependent replay state",
        );
      report.browserReference[route] = run.controlHash;
      let row;
      while ((row = await page.evaluate(() => window.study.next()))) {
        const { tick, key, film: clip } = row;
        row.views = {};
        const prefix = group(route, label) + "-61adf95-" + label + "-" + route + "-t" + tick;
        if (row.native) {
          row.native.file = "frames/" + prefix + "-graybox.png";
          row.native.hud = "frames/" + prefix + "-graybox-HUD.png";
          const baseline = await page.evaluate(() => window.study.baseline());
          save(row.native.file, Buffer.from(baseline.split(",")[1], "base64"));
          save(row.native.hud, await page.screenshot({ scale: "css", animations: "disabled" }));
        }
        for (const v of variants[route]) {
          const { png, ...data } = await page.evaluate((m) => window.study.paint(m), v);
          const screenshot = await page.screenshot({ scale: "css", animations: "disabled" });
          if (key) {
            data.file = "frames/" + prefix + "-" + v + ".png";
            data.hud = data.file.replace(".png", "-HUD.png");
            save(data.file, Buffer.from(png.split(",")[1], "base64"));
            save(data.hud, screenshot);
            if (route === "coins" && v === "original" && [275, 305].includes(tick)) {
              const old = prior.frames.find((f) => f.tick === tick);
              data.arrivalControl = arrival.outputs[old.variants.A.file];
              assert.equal(
                report.outputs[data.file],
                data.arrivalControl,
                "Arrival pixels changed",
              );
              data.arrivalHUD = arrival.outputs[old.variants.A.hudFile];
              data.hudIdentical = report.outputs[data.hud] === data.arrivalHUD;
            }
          }
          if (clip) {
            const dir = join(film, clip.scene + "-" + v);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, clip.index + ".png"), screenshot, { flag: "wx" });
            data.motionHash = hash(screenshot);
          }
          row.views[v] = data;
        }
        row.restoredNativeHash = await page.evaluate(() => window.study.restore());
        if (row.native)
          assert.equal(
            row.restoredNativeHash,
            report.outputs[row.native.file],
            "Graybox did not restore",
          );
        if (key && route === "coins" && [275, 305].includes(tick)) {
          const old = prior.frames.find((f) => f.tick === tick);
          assert.equal(
            row.restoredNativeHash,
            arrival.outputs[old.variants.graybox.file],
            "Graybox pixels changed",
          );
        }
        run.frames.push(row);
        if (key)
          console.log(
            prefix,
            Object.values(row.views).map((v) => [
              v.patch.visible,
              v.patch.hud,
              v.pickup?.clear,
              v.pickup?.post,
              v.pickup?.pom,
              v.hudIdentical,
            ]),
          );
      }
      Object.assign(run, await page.evaluate(() => window.study.finish()));
      const expected = structuredClone(ref.summary);
      expected.stateHash = run.controlHash;
      for (const key in expected.frameHashes)
        expected.frameHashes[key] = hash(browserReference[Number(key) - 1]);
      if (args.quick)
        for (const key of Object.keys(expected.frameHashes))
          if (!run.frames.some((f) => f.tick === Number(key))) delete expected.frameHashes[key];
      assert.deepEqual(run.summary, expected, "Signed state, save or reload mismatch");
      await page.close();
      assert.deepEqual(errors, []);
      const file = "runs/" + label + "-" + route + ".json";
      save(file, json(run));
      report.runs.push(file);
      console.log("Verified", file, run.nearChecks, run.frames.length);
    }
  }
  clean(game, runtime);
  clean(art, study);
  assert.deepEqual(toolHashes, digests(here, toolFiles));
  assert.deepEqual(sourceHashes, digests(game, Object.keys(sourceHashes)));
  assert.deepEqual(inputHashes, digests(src, Object.keys(inputHashes)));
  report.clean = true;
  writeFileSync(join(out, "manifest.json"), json(report), { flag: "wx" });
} finally {
  await browser?.close();
  await server.close();
}
