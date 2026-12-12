import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { profiles, states, checkScene, signed } from "../checks.mjs";
import { mountInlay } from "../inlay.mjs";
import { captureWorld } from "../scene.mjs";
import { installBrass } from "./brass.mjs";
import { first, guard, origin, game, pip, launch, save, newDir, png, hash } from "./common.mjs";

async function inspect({ prior, update, w }) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = w.viewport;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  async function get(url, gray = false) {
    const img = new Image();
    img.src = url;
    await img.decode();
    c.filter = gray ? "grayscale(1)" : "none";
    c.drawImage(img, 0, 0);
    return c.getImageData(0, 0, canvas.width, canvas.height).data;
  }
  const a = new Uint32Array((await get(prior)).buffer);
  const b = new Uint32Array((await get(update)).buffer);
  const {
    center: [cx, cy],
    pixelWidth,
  } = w.seals[1];
  const inside = (i) =>
    Math.max(
      Math.abs((i % canvas.width) + 0.5 - cx),
      Math.abs(Math.floor(i / canvas.width) + 0.5 - cy),
    ) <
    0.66 * pixelWidth;
  let changed = 0,
    outside = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    changed++;
    if (!inside(i)) outside++;
  }
  const sample = async (url) => {
    const values = await get(url, true),
      r = [];
    for (let i = 0; i < a.length; i++) if (inside(i)) r.push(values[4 * i]);
    return r;
  };
  const old = await sample(prior),
    now = await sample(update),
    gray = canvas.toDataURL();
  const prev = window.graySample;
  const count = (row, ref) => row.filter((n, i) => Math.abs(n - ref[i]) >= 64).length;
  const delta = prev ? { prior: count(old, prev.old), revised: count(now, prev.now) } : null;
  window.graySample = { old, now };
  return { changed, outside, delta, gray, sample: now.length };
}

guard();
const out = newDir(process.argv[2]);
const { mountCameraFixture } = await import(
  pathToFileURL(join(game, "scripts/alpha-camera-check.mjs"))
);
const browser = await launch();
const data = { signed, browser: browser.version(), profiles: {} };
try {
  for (const [name, [width, height]] of Object.entries(profiles)) {
    const dir = newDir(join(out, name)),
      mobile = name !== "desktop";
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await mountCameraFixture(page, origin);
    const refs = await page.evaluate(mountInlay, pip.toString("base64"));
    const texture = await page.evaluate(installBrass);
    png(join(dir, "brass-map.png"), texture);
    for (const [id, url] of Object.entries(refs)) png(join(dir, id + ".png"), url);
    const rows = {};
    for (const key of Object.keys(states)) {
      const { png: base, data: w } = await page.evaluate(captureWorld, { key, width, height });
      // The archived JSON normalizes IEEE negative zero in the camera matrix.
      checkScene(JSON.parse(JSON.stringify(w)), first.profiles[name].worlds.empty, first.ids);
      const { png: prior, restored } = await page.evaluate((d) => window.renderInlay(d), w);
      assert.ok(base === restored, "First study did not revert");
      const v = await page.evaluate((d) => window.brassFrame(d), w);
      assert.ok(v.restored === base, "Brass study did not revert");
      assert.deepEqual(v.replaced, states[key].durable);
      for (const [kind, url] of Object.entries({ signed: base, study: prior })) {
        const digest = hash(Buffer.from(url.split(",")[1], "base64"));
        assert.equal(
          digest,
          first.files[name + "/ART-SK-V05-" + key + "-" + kind + ".png"],
          name + " " + key + " " + kind,
        );
      }
      const { gray, ...result } = await page.evaluate(inspect, { prior, update: v.png, w });
      assert.equal(result.changed > 0, !!w.durable.length);
      assert.equal(result.outside, 0);
      png(join(dir, key + "-first.png"), prior);
      png(join(dir, key + "-brass.png"), v.png);
      png(join(dir, key + "-brass-gray.png"), gray);
      rows[key] = {
        ...result,
        replaced: v.replaced,
        replayTicks: w.replay.ticks,
        counts: v.counts,
        restored: true,
        originalsMatched: true,
      };
      console.log(name, key, result);
    }
    await page.evaluate(() => {
      window.disposeBrass();
      window.disposeInlay();
      window.__camQa.dispose();
    });
    await page.close();
    assert.deepEqual(errors, []);
    data.profiles[name] = rows;
    save(join(dir, "results.json"), rows);
  }
  guard();
  save(join(out, "finish.json"), data);
} finally {
  await browser.close();
}
