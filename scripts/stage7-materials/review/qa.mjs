// Exercise the exact files destined for the review and phone kit, isolated
// from any production session. No external requests or physical claims.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { parseArgs } from "node:util";
import { check } from "../protocol.mjs";
import { equal } from "../evidence.mjs";
import { verifyTrial } from "../debrief.mjs";
import { serve } from "../serve.mjs";
import { notes } from "./notes.mjs";
const { values: v } = parseArgs({
  options: {
    game: { type: "string" },
    root: { type: "string" },
    out: { type: "string" },
    stage: { type: "string" },
  },
});
check(
  v.game && v.root && v.out && ["review", "device"].includes(v.stage),
  "--game <signed> --root <evidence> --out <new folder> --stage review|device",
);
const root = resolve(v.root),
  out = resolve(v.out),
  kit = join(root, "Device");
check(!existsSync(out), "Use new output folder");
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(join(resolve(v.game), "package.json"))("playwright");
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
const report = {
  version: browser.version(),
  stage: v.stage,
  started: new Date().toISOString(),
  errors,
  views: 0,
  captures: [],
  hardware: false,
};
const observed = (page) => {
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 180));
  });
  page.on("requestfailed", (r) => {
    if (r.failure()?.errorText !== "net::ERR_ABORTED") errors.push(r.url().slice(0, 180));
  });
};
async function capture(page, name) {
  const metrics = await page.evaluate(async () => {
    await document.fonts.ready;
    const box = document.querySelector("#panel");
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      content: document.documentElement.scrollWidth,
      panelOverflow: box ? Math.max(0, box.scrollWidth - box.clientWidth) : 0,
    };
  });
  check(
    metrics.content <= metrics.width + 1 && !metrics.panelOverflow,
    "Horizontal overflow " + name + " " + JSON.stringify(metrics),
  );
  await page.screenshot({ path: join(out, name + ".png"), fullPage: true, animations: "disabled" });
  report.captures.push({ name, ...metrics });
}
async function device() {
  const server = await serve(kit);
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      acceptDownloads: true,
    });
    const page = await context.newPage();
    observed(page);
    page.on("request", (r) => {
      if (![url, "blob:", "data:"].some((s) => r.url().startsWith(s)))
        errors.push("Unexpected network request");
    });
    await page.goto(url);
    await page.locator("#device").waitFor();
    await capture(page, "portrait-form");
    await page.fill("#device", "Lab QA · emulated Chromium · rotation check");
    await page.selectOption("#scope", "fit");
    await page.click("form button");
    await page.locator("#playfield canvas").waitFor();
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(
      () => document.getElementById("info").textContent.startsWith("Run stopped."),
      null,
      { timeout: 60000 },
    );
    report.abort = await page.locator("#info").textContent();
    check(report.abort.includes("rotated"), "Orientation change not detected " + report.abort);
    check((await page.locator("#results a").count()) === 0, "Partial run exposed");
    await page.locator("#info").scrollIntoViewIfNeeded();
    await capture(page, "rotated");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.locator("#device").waitFor();
    await page.fill("#device", "Lab QA · Chromium SwiftShader · 390 × 844 touch simulation");
    await page.selectOption("#scope", "native");
    await page.click("form button");
    await page.locator("#playfield canvas").waitFor();
    console.log("Public device form started");
    await page.locator("#panel:not([hidden])").waitFor({ timeout: 2400000 });
    const status = await page.locator("#info").textContent();
    check(status.startsWith("Run complete.") && status.includes("Software renderer"), status);
    const a = page.locator("#results a[download]");
    await a.scrollIntoViewIfNeeded();
    await capture(page, "portrait-complete");
    const [download] = await Promise.all([page.waitForEvent("download"), a.click()]);
    check(
      /^Starstep-signed-390x844-\d+\.json$/.test(download.suggestedFilename()),
      "Unexpected export filename",
    );
    const file = join(out, "download.json");
    await download.saveAs(file);
    const run = JSON.parse(readFileSync(file));
    const build = JSON.parse(readFileSync(join(kit, "build.json")));
    report.result = verifyTrial(run, build.expected);
    report.rows = await page.locator("#results tr").count();
    equal(report.rows, 9, "eight pass rows and one header");
    equal(await page.evaluate(() => localStorage.length), 0, "temporary save removal");
    await context.close();
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
async function review() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 975 },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  observed(page);
  const base = "http://proof.invalid/";
  let htmlOnly = false,
    requested = [];
  await page.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.protocol === "data:") return r.continue();
    const name = u.pathname.slice(1);
    if (u.hostname !== "proof.invalid" || name.includes("..") || !existsSync(join(root, name))) {
      errors.push("Unresolved request " + name);
      return r.abort();
    }
    if (htmlOnly) requested.push(name);
    return r.fulfill({ path: join(root, name) });
  });
  const ready = async () => {
    await page.waitForFunction(() => {
      const p = document.getElementById("panes");
      return (
        p && (p.getAttribute("aria-busy") === "false" || !document.getElementById("oops").hidden)
      );
    });
    const state = await page.evaluate(() => {
      const q = (id) => document.getElementById(id);
      const a = q("a"),
        b = q("b");
      return {
        loaded:
          q("oops").hidden &&
          a.complete &&
          b.complete &&
          a.naturalWidth > 0 &&
          a.naturalWidth === b.naturalWidth,
        w: a.naturalWidth,
        h: a.naturalHeight,
        shot: q("shot").value,
        wire: !q("ab").hidden && q("ab").naturalWidth > 0,
        title: q("title").textContent,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    check(state.loaded && state.overflow <= 1, "Load or layout error " + JSON.stringify(state));
    return state;
  };
  const option = async (id, value) => {
    await page.locator("#" + id + ' button[data-value="' + value + '"]').click();
    return ready();
  };
  const shot = async (id) => {
    await page.selectOption("#shot", id);
    return ready();
  };
  await page.goto(base + "Review.html");
  await ready();
  await capture(page, "wide");
  equal(await page.locator("#plot tr").count(), 12, "graph poses");
  for (const metric of ["soil", "brightness", "outline"]) {
    await page.selectOption("#which", metric);
    const text = await page.textContent("#graphFoot");
    const expected = metric === "soil" ? [9, 0] : metric === "brightness" ? [12, 0] : [4, 8];
    check(
      text.includes("higher in " + expected[0] + " views") &&
        text.includes("higher in " + expected[1] + "."),
      "Graph totals " + metric + " " + text,
    );
  }
  await page.locator("#plot button").filter({ hasText: "At the wall" }).click();
  equal((await ready()).shot, "wall", "chart opens correct shot");
  report.gray = 0;
  report.hud = 0;
  report.overlays = 0;
  const dimensions = { desktop: [1920, 1080], portrait: [526, 1139], landscape: [1139, 526] };
  for (const [profile, size] of Object.entries(dimensions)) {
    await option("profile", profile);
    await page.check("#bounds");
    await ready();
    for (const [scope, views] of Object.entries(notes)) {
      await option("scope", scope);
      for (const [id, [title]] of Object.entries(views)) {
        const state = await shot(id);
        equal(
          [state.w, state.h, state.title],
          size.concat(title),
          profile + " " + scope + " " + id,
        );
        check(state.wire, "Missing overlay " + id);
        const gray = await option("layer", "gray");
        equal([gray.w, gray.h], size, "grayscale dimensions");
        check(
          await page
            .locator("#rawA")
            .getAttribute("href")
            .then((h) => h.endsWith("/" + id + "/A-gray.png")),
          "Wrong grayscale link",
        );
        report.gray++;
        if (await page.locator('#layer button[data-value="HUD"]').isEnabled()) {
          const hud = await option("layer", "HUD");
          equal(
            [hud.w, hud.h],
            profile === "desktop" ? [1920, 1080] : profile === "portrait" ? [390, 844] : [844, 390],
            "HUD dimensions",
          );
          report.hud++;
        }
        await option("layer", "color");
        report.overlays++;
        report.views++;
      }
    }
  }
  equal([report.gray, report.hud, report.overlays], [45, 12, 45], "layer coverage");
  await option("profile", "portrait");
  await option("scope", "signed");
  await shot("land");
  const ui = await option("layer", "HUD");
  equal([ui.w, ui.h], [390, 844], "phone HUD");
  await page.check("#bounds");
  check((await ready()).wire, "Missing overlay");
  await capture(page, "touch-hud");
  await option("profile", "desktop");
  await option("layer", "gray");
  await option("layout", "wipe");
  await page.click("#zoom");
  await page.locator("#reveal").focus();
  await page.keyboard.press("ArrowRight");
  equal(await page.locator("#reveal").inputValue(), "51", "keyboard wipe");
  await ready();
  await capture(page, "detail");
  await page.click("#zoom");
  await page.uncheck("#bounds");
  await option("layer", "color");
  await page.click('[data-go="fit/gate"]');
  await ready();
  await capture(page, "fit-gate");
  await page.goto(base + "Review.html#v/portrait/signed/land/HUD/wipe/bounds");
  await page.reload();
  let state = await ready();
  equal([state.shot, state.w, state.h, state.wire], ["land", 390, 844, true], "local bookmark");
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [768, 1024],
    [430, 900],
    [390, 844],
    [360, 780],
    [320, 664],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + "Review.html");
    await page.reload();
    await ready();
    await capture(page, "screen-" + width);
  }
  htmlOnly = true;
  await page.goto(base + "Portable.html");
  await ready();
  await capture(page, "standalone");
  for (const [scope, views] of Object.entries(notes)) {
    await option("scope", scope);
    for (const id of Object.keys(views)) {
      const pic = await shot(id);
      equal([pic.w, pic.h], dimensions.landscape, "portable dimensions");
      report.views++;
    }
  }
  await page.check("#bounds");
  check((await ready()).wire, "Embedded overlay");
  equal(requested, ["Portable.html"], "single-file edition dependencies");
  await ctx.close();
}
try {
  if (v.stage === "device") await device();
  else await review();
  check(!errors.length, "Browser errors " + JSON.stringify(errors));
  report.completed = new Date().toISOString();
  console.log("Verified", v.stage, report.views, report.captures.length);
} finally {
  writeFileSync(join(out, "results.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close();
}
