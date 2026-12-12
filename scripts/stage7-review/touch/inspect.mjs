// Reproduce the Timber Trail miss under the signed touch prompts.
// This is an automated visual comparison. It never creates a device observation.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import { checkedInput, clean, hash, runtime, study } from "../../stage7-arrival/checks.mjs";
import { serve } from "../../stage7-materials/serve.mjs";
import { archive, here, json } from "../sources.mjs";

const args = process.argv.slice(2);
assert.equal(args.length, 4, "Supply SIGNED STAGE7 TOUCH_KIT NEW_DIR");
const [game, evidence, kit, out] = args.map((n) => resolve(n));
clean(game, runtime);
const m = JSON.parse(
  checkedInput(evidence, "Meadow/manifest.json", archive["Meadow/manifest.json"]),
);
const build = readFileSync(join(kit, "build.json"));
const b = JSON.parse(build);
assert.equal(b.runtime, runtime);
assert.equal(b.study, study);
assert.equal(b.routeSha256, m.outputs["replays/miss.json"]);
assert.deepEqual(b.archive, archive);
assert.deepEqual(b.sourceHashes, m.sourceHashes);
for (const [f, h] of Object.entries(b.outputs)) {
  assert.match(f, /^(assets\/)?[a-zA-Z02]+\.[a-z2]+$/);
  checkedInput(kit, f, h);
}
for (const [f, h] of Object.entries(b.toolHashes)) {
  const path = resolve(here, f);
  assert.ok(path.startsWith(resolve(here, "..") + sep));
  checkedInput(here, f, h);
}
const report = {
  scope: "Software visual comparison only. No hardware or participant results.",
  runtime,
  study,
  kitSha256: hash(build),
  inspector: hash(readFileSync(new URL(import.meta.url))),
  archive,
  routeSha256: b.routeSha256,
  browser: m.browser,
  profiles: {},
  outputs: {},
};
const save = (file, bytes) => {
  writeFileSync(join(out, file), bytes, { flag: "wx" });
  report.outputs[file] = hash(bytes);
};
const adapt = (hud) =>
  hud.map((z) => ({
    ...z,
    label: z.label.replace("hold Shift, then press Space", "hold Crouch, then press Jump"),
  }));
function match(view, tick, mode, old) {
  const c = old.contactSeries.find((f) => f.tick === tick);
  const k = old.frames.find((f) => f.tick === tick);
  const eq = (a, b, field) => assert.deepEqual(a, b, [old.label, mode, tick, field].join(" "));
  eq(view.device, "touch", "prompt");
  if (c) {
    eq(view.pose, c.pose, "simulation");
    eq(view.camera, c.lens, "camera");
    eq(view.landing, c.landing, "marker anchor");
    eq(view.hud, adapt(c.hud), "HUD");
    eq(view.disc, mode === "A" ? c.held : c.native, "marker");
  }
  if (k?.key) {
    const a = k.shared;
    eq(view.pose, a.player, "player");
    eq(view.hero, a.pose.root, "hero");
    eq(view.camera, a.camera, "camera");
    eq(view.eyeMatrix, a.view, "view");
    eq(view.projection, a.projection, "projection");
    eq(view.lamp, a.lights[1].at, "sun");
    eq(view.fog, a.fog, "fog");
    eq(view.landing, a.landing, "landing");
    eq(view.hud, adapt(a.hud.surfaces), "overlays");
    const orig = mode === "A" ? k.views.held : k.native;
    eq(view.patch, orig.patch, "landing visibility");
    eq(view.disc, orig.disc, "visible marker");
    if (mode === "A") eq(view.bounds, orig.hero, "Pip bounds");
  }
  const { bounds, patch, disc, ...shared } = view;
  return { shared, look: { bounds, patch, disc } };
}
async function capture(browser, base, orientation, width, height) {
  const file = "runs/" + orientation + "-miss.json";
  const old = JSON.parse(checkedInput(join(evidence, "Meadow"), file, m.outputs[file]));
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("requestfailed", (r) => errors.push(r.url()));
  try {
    await page.route("**/*", (route) =>
      route.request().url().startsWith(base) ? route.continue() : route.abort(),
    );
    await page.goto(base + "?inspect=1");
    await page.evaluate(async () => {
      window.probe = await window.MeadowReview.start({ mode: "A", live: false, cancel: () => {} });
    });
    const series = [];
    for (const tick of [...old.contactSeries.map((v) => v.tick), 629]) {
      const entry = { tick };
      for (const mode of ["graybox", "A"]) {
        const view = await page.evaluate(
          ({ mode, tick }) => {
            const s = window.probe;
            while (s.tick < tick) s.next();
            return JSON.parse(JSON.stringify(s.draw(mode, true)));
          },
          { mode, tick },
        );
        const { shared, look } = match(view, tick, mode, old);
        if (entry.shared) assert.deepEqual(shared, entry.shared, "Paired views differ");
        else entry.shared = shared;
        entry[mode] = look;
        if (tick >= 609 && tick <= 614) {
          look.image = [orientation, mode, tick].join("-") + ".png";
          save(look.image, await page.screenshot({ scale: "css", animations: "disabled" }));
        }
      }
      series.push(entry);
    }
    const result = await page.evaluate(() => {
      const s = window.probe;
      while (s.tick < 654) s.next();
      return s.finish();
    });
    assert.deepEqual(errors, []);
    assert.equal(result.terrainHash, old.terrainHash);
    assert.equal(result.profile.automation, true);
    assert.deepEqual(result.disposed, { geometries: 0, textures: 0 });
    for (const k of ["viewport", "buffer", "dpr", "ratio", "shadowMap", "gpu"])
      assert.deepEqual(result.profile[k], old.settings[k], k);
    assert.equal(result.frames.length, 70);
    assert.ok(result.frames.every((f) => f.prompt === "touch"));
    const details = orientation + ".json";
    save(details, json({ controlFile: file, controlSha256: m.outputs[file], result, series }));
    const visible = series
      .filter((f) => f.tick >= 609 && f.tick <= 614)
      .map((f) => ({
        tick: f.tick,
        graybox: f.graybox.disc.outsideHud,
        A: f.A.disc.outsideHud,
        grassBeforeHud: f.A.patch.beforeHud,
        grassClear: f.A.patch.visible,
      }));
    report.profiles[orientation] = {
      details,
      profile: result.profile,
      terrainHash: result.terrainHash,
      controlHash: result.controlHash,
      comparisonPairs: series.length,
      visible,
      disposed: result.disposed,
    };
    console.log(orientation, visible);
  } finally {
    await page.close();
  }
}
mkdirSync(out);
const { chromium } = createRequire(join(game, "package.json"))("playwright");
const browser = await chromium.launch({ args: m.browser.flags });
try {
  assert.equal(browser.version(), m.browser.chromium);
  const srv = await serve(kit);
  try {
    const base = "http://127.0.0.1:" + srv.address().port + "/";
    await capture(browser, base, "portrait", 390, 844);
    await capture(browser, base, "landscape", 844, 390);
  } finally {
    srv.close();
  }
} finally {
  await browser.close();
}
const { portrait, landscape } = report.profiles;
assert.equal(portrait.controlHash, landscape.controlHash);
assert.equal(portrait.terrainHash, landscape.terrainHash);
clean(game, runtime);
writeFileSync(join(out, "manifest.json"), json(report), { flag: "wx" });
