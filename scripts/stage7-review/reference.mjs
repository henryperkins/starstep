// Offline signed comparison. Run gates.mjs first and always use a fresh output directory.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  hash,
  runtime,
  checkGateLogs,
  checkCameraEvidence,
  checkReplay,
  checkView,
} from "../stage7-arrival/checks.mjs";
import { sources, json } from "./sources.mjs";

const names = ["game", "art", "evidence", "gates", "out"];
const { values } = parseArgs({
  options: Object.fromEntries(names.map((n) => [n, { type: "string" }])),
});
assert.ok(
  names.every((n) => values[n]),
  "Supply --game --art --evidence --gates --out",
);
const [game, art, evidence, gates, out] = names.map((n) => resolve(values[n]));
const input = sources(game, art, evidence);
const { provenance, arrival, tool } = input;
tool("reference.mjs");
const gateFiles = [
  "freeze.log",
  "course.log",
  "asset.log",
  "focused.log",
  "camera.log",
  ...["summary", "m2-camera-hud", "crest-browser-summary"].map((n) => "geometry/" + n + ".json"),
];
const logs = gateFiles.map((f) => readFileSync(join(gates, f), "utf8"));
assert.match(logs[0], /"freeze":"unchanged","courses":4,"legalReplays":14/);
checkGateLogs(...logs.slice(1, 4));
assert.ok(logs[4].includes(runtime));
checkCameraEvidence(...logs.slice(5).map((s) => JSON.parse(s)));
const fixture = await input.bundle("scene.mjs", {
  "scene.mjs": tool("../stage7-arrival/scene.mjs", arrival.toolHashes["scene.mjs"]),
});
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="data:,"><style>@font-face{font-family:"Baloo 2";font-weight:600;src:url("/baloo2.woff2")}@font-face{font-family:"Baloo 2";font-weight:700;src:url("/baloo2.woff2")}@font-face{font-family:"Outfit";font-weight:400;src:url("/outfit.woff2")}@font-face{font-family:"Outfit";font-weight:500;src:url("/outfit.woff2")}@font-face{font-family:"Outfit";font-weight:600;src:url("/outfit.woff2")}@font-face{font-family:"Outfit";font-weight:700;src:url("/outfit.woff2")}</style>
<body><main class="game-root relative h-dvh w-full overflow-hidden bg-keep-sky text-keep-ink"><canvas class="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabindex="-1"></canvas><div id="overlay"></div></main><script src="/fixture.js"></script></body></html>`;
const files = new Map([
  ["/", ["text/html; charset=utf-8", html]],
  ["/fixture.js", ["text/javascript", fixture]],
  ...Object.entries(input.fonts).map(([n, b]) => ["/" + n, ["font/woff2", b]]),
]);
const report = {
  schema: "starstep/meadow-reference/2",
  capturedAt: new Date().toISOString(),
  ...provenance,
  bundleSha256: hash(fixture),
  htmlSha256: hash(html),
  reference: "ART-MR-V01-61adf95-rest-A-r2.png",
  choices: {
    profile: "A",
    post: 0.58,
    ordinaryGold: "stamped",
    treesWestOfM05: "omit",
    M03: "in place",
    sky: "signed procedural",
    geometry: "signed",
  },
  knownIssues: [
    "Provisional visual study only. No physical-device, production or D8 approval inferred.",
    "Static reference Pip on the original root. The Orchard study supplies the critters and foliage.",
    "The archived sky tile is verified offscreen only. No panorama enters the scene.",
    "The two unsupported trees are omitted. The M03 base still extends beyond the summit.",
    "Tick 0 is the grounded fixture. Positive ticks replay the signed entry with released keyboard input and an empty save. Touch controls use emulated sizes.",
    "At rest the pom still covers some first-coin rays. The critter temporarily exits the portrait view.",
  ],
  outputs: {},
  runs: [],
};
mkdirSync(out);
function save(name, bytes) {
  assert.match(name, /^[a-zA-Z0-9][a-zA-Z0-9_./-]+$/);
  assert.ok(!name.includes("..") && !report.outputs[name]);
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), bytes, { flag: "wx" });
  return (report.outputs[name] = hash(bytes));
}
gateFiles.forEach((f, i) => save("checks/" + f, logs[i]));
const png = (s) => Buffer.from(s.split(",")[1], "base64");
const browser = await input
  .deps("playwright")
  .chromium.launch({ args: input.meadow.browser.flags });
try {
  report.browser = { chromium: browser.version(), flags: input.meadow.browser.flags };
  assert.deepEqual(report.browser, input.meadow.browser);
  for (const prior of arrival.runs) {
    const { label, profile } = prior;
    const [width, height] = profile.viewport;
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: profile.dpr,
      hasTouch: profile.touch,
      isMobile: profile.touch,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.route("**/*", (route) => {
      const { pathname, origin } = new URL(route.request().url());
      const data = origin === "http://localhost" && files.get(pathname);
      if (!data) {
        errors.push("Unexpected request " + route.request().url());
        return route.abort();
      }
      return route.fulfill({ contentType: data[0], body: data[1] });
    });
    await page.goto("http://localhost/");
    assert.deepEqual(errors, []);
    const { entry, paint, ...run } = await page.evaluate(
      (data) => window.MeadowReview.mount(data),
      {
        pipBytes: input.pip.toString("base64"),
        orchardBytes: input.orchard.toString("base64"),
        freeze: input.freeze,
        referenceMaps: arrival.paintHashes,
      },
    );
    const replay = json({ manifestVersion: 2, startSave: null, tickInputs: entry });
    const name = "ART-MR-V01-entry-inputs.json";
    assert.equal(hash(replay), arrival.outputs[name]);
    if (!report.outputs[name]) save(name, replay);
    assert.deepEqual(
      Object.fromEntries(Object.entries(paint).map(([n, p]) => [n, hash(png(p))])),
      arrival.paintHashes,
    );
    for (const key of [
      "profile",
      "terrainHash",
      "anchors",
      "pipBounds",
      "solids",
      "pristineCounts",
    ])
      assert.deepEqual(run[key], prior[key], key + " drift");
    Object.assign(run, { label, frames: [] });
    for (const old of prior.frames) {
      const { tick } = old;
      const pose = await page.evaluate((t) => window.arrival.pose(t), tick);
      assert.deepEqual(pose, { input: old.input, state: old.state });
      const frame = { tick, ...pose, variants: {} };
      const id =
        (profile.touch ? "ART-MR-V07-61adf95-" + label : "ART-MR-V01-61adf95") +
        "-" +
        (tick ? "t" + tick : "rest");
      for (const mode of ["graybox", "A"]) {
        const {
          shared,
          variant,
          png: data,
        } = await page.evaluate((m) => window.arrival.capture(m), mode);
        // The JSON archive serializes negative zero as zero. Compare live pairs directly.
        if (frame.shared) assert.deepEqual(shared, frame.shared, "Live pair drift");
        assert.deepEqual(
          JSON.parse(JSON.stringify(shared)),
          old.shared,
          label + " " + tick + " " + mode + " changed signed camera, lighting, pose or HUD",
        );
        frame.shared = shared;
        const base = id + (mode === "A" ? "-A-r2" : "-graybox");
        variant.file = base + ".png";
        variant.hudFile = base + "-HUD.png";
        const image = save(variant.file, png(data));
        const hud = save(
          variant.hudFile,
          await page.screenshot({ scale: "css", animations: "disabled" }),
        );
        if (mode === "graybox") {
          assert.deepEqual(variant, old.variants.graybox);
          assert.equal(image, arrival.outputs[variant.file], "Signed image changed");
          assert.equal(hud, arrival.outputs[variant.hudFile], "Signed HUD image changed");
        } else {
          assert.notEqual(image, arrival.outputs[old.variants.A.file], "Reused earlier A");
          assert.deepEqual(variant.hero, old.variants.A.hero);
          assert.deepEqual(variant.critter, old.variants.A.critter);
        }
        frame.variants[mode] = variant;
      }
      const restored = await page.evaluate(() => window.arrival.capture("graybox"));
      assert.deepEqual(restored.shared, frame.shared);
      frame.roundTrip = hash(png(restored.png)) === report.outputs[frame.variants.graybox.file];
      checkView(frame, run.profile);
      if (tick === 305) assert.equal(frame.variants.A.coinSightline.post, 0);
      run.frames.push(frame);
      console.log(id, frame.variants.A.coinSightline.clearOfBoth);
    }
    run.replay = await page.evaluate(() => window.arrival.patrol());
    checkReplay(run.replay);
    assert.deepEqual(run.replay, prior.replay);
    run.disposed = await page.evaluate(() => window.arrival.finish());
    await page.close();
    assert.deepEqual(errors, []);
    report.runs.push(run);
  }
  input.verify();
  assert.ok(report.outputs[report.reference]);
  writeFileSync(join(out, "manifest.json"), json(report), { flag: "wx" });
  console.log(report.reference, report.outputs[report.reference]);
} finally {
  await browser.close();
}
