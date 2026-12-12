import { createRequire } from "node:module";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { parseArgs } from "node:util";
import { serve } from "./serve.mjs";
import { CASES, PROFILES, GAME, ART, PIP, check } from "./protocol.mjs";
const { values: v } = parseArgs({
  options: {
    game: { type: "string" },
    site: { type: "string" },
    stage: { type: "string" },
    out: { type: "string" },
    profile: { type: "string" },
    cases: { type: "string" },
    smoke: { type: "boolean" },
    scope: { type: "string" },
  },
});
check(
  v.game && v.site && v.out && ["visual", "timing", "network"].includes(v.stage),
  "--game <signed> --site <kit> --out <new directory> --stage visual|timing|network",
);
const site = resolve(v.site),
  out = resolve(v.out);
const { chromium } = createRequire(join(resolve(v.game), "package.json"))("playwright");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const build = JSON.parse(fs.readFileSync(join(site, "build.json"), "utf8"));
check(build.game === GAME && build.art === ART && build.pip === PIP, "Build mismatch");
check(!fs.existsSync(out), "Use a new output folder");
fs.mkdirSync(out, { recursive: true });
const srv = await serve(site);
const base = "http://127.0.0.1:" + srv.address().port + "/";
const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
  args,
});
const report = {
  schema: 1,
  stage: v.stage,
  smoke: !!v.smoke,
  game: GAME,
  art: ART,
  pip: PIP,
  kit: hash(fs.readFileSync(join(site, "lab.js"))),
  start: new Date().toISOString(),
  browser: browser.version(),
  args,
  hardware: false,
  ownerDecision: "Open",
  runs: [],
  outputs: {},
};
function save(name, data) {
  const target = join(out, name);
  check(!fs.existsSync(target), "Duplicate file " + name);
  fs.mkdirSync(resolve(target, ".."), { recursive: true });
  fs.writeFileSync(target, data);
  return (report.outputs[name] = hash(data));
}
function checkpoint() {
  fs.writeFileSync(join(out, "manifest.json"), JSON.stringify(report, null, 2) + "\n");
}
try {
  for (const p of v.profile ? v.profile.split(",") : Object.keys(PROFILES)) {
    const [width, height, dpr] = PROFILES[p],
      phone = p !== "desktop";
    const scopes = v.stage === "timing" ? (v.scope ? [v.scope] : ["signed", "fit"]) : [null];
    for (const scope of scopes) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        isMobile: phone,
        hasTouch: phone,
      });
      const page = await context.newPage();
      const log = { profile: p, scope, errors: [], notes: [], cases: [] };
      report.runs.push(log);
      const consoleLog = (m) => {
        if (m.type() === "error") log.errors.push(m.text().slice(0, 260));
        else if (m.type() === "warning") log.notes.push(m.text().slice(0, 260));
      };
      page.on("console", consoleLog);
      page.on("pageerror", (e) => log.errors.push(e.message.slice(0, 320)));
      page.on("request", (r) => {
        if (
          !r.url().startsWith(base) &&
          !r.url().startsWith("blob:") &&
          !r.url().startsWith("data:")
        )
          log.errors.push("External request " + r.url().slice(0, 80));
      });
      let folder;
      await page.exposeFunction("stage7write", (name, url, digest) => {
        check(
          /^(A|B|A-gray|B-gray|ids|bounds|control)$/.test(name) &&
            url.startsWith("data:image/png;base64,"),
          "Unexpected evidence",
        );
        const data = Buffer.from(url.split(",")[1], "base64");
        check(save(folder + "/" + name + ".png", data) === digest, "PNG digest drift");
      });
      await page.exposeFunction("telemetry", (e) =>
        console.log(new Date().toISOString(), p, scope, e.order, e.mode, e.pass, e.id || ""),
      );
      if (v.stage === "network") {
        const dev = await context.newCDPSession(page);
        await dev.send("Network.enable");
        await dev.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 100,
          downloadThroughput: 1250000,
          uploadThroughput: 1250000,
          connectionType: "cellular4g",
        });
      }
      await page.goto(base + "#capture", { waitUntil: "load", timeout: 60000 });
      if (v.stage === "timing") {
        const result = await page.evaluate((opts) => window.review.time(opts), {
          device: "Chromium SwiftShader · " + p + " viewport",
          fit: scope === "fit",
          smoke: !!v.smoke,
        });
        log.file = p + "-" + scope + ".json";
        save(log.file, JSON.stringify(result, null, 2) + "\n");
      } else {
        log.info = await page.evaluate(() => window.review.init());
        if (v.stage === "visual") {
          const selection = v.cases ? v.cases.split(",") : Object.keys(CASES);
          for (const fit of [false, true])
            for (const id of selection) {
              const def = CASES[id];
              if (fit && !def.fit) continue;
              const first = log.cases.length % 2 ? "B" : "A";
              folder = p + "/" + (fit ? "fit" : "signed") + "/" + id;
              const result = await page.evaluate(
                (args) => window.rig.pair(...args),
                [id, fit, first],
              );
              if (def.hud && !fit) {
                result.hud = {};
                for (const mode of ["A", "B"]) {
                  const meta = await page.evaluate(
                    ([key, m]) => window.rig.withHud(key, m),
                    [id, mode],
                  );
                  check(meta.touch === phone, "Touch controls");
                  result.hud[mode] = meta;
                  const png = await page.screenshot({
                    type: "png",
                    scale: "css",
                    animations: "disabled",
                    timeout: 30000,
                  });
                  result.evidence[mode + "-HUD"] = save(folder + "/" + mode + "-HUD.png", png);
                }
                check(JSON.stringify(result.hud.A) === JSON.stringify(result.hud.B), "HUD changed");
              }
              log.cases.push(result);
              const pip = result.result.byRole.pip;
              console.log(
                folder,
                "Pip pixels",
                pip.A.n,
                "luma",
                pip.A.mean.toFixed(1),
                pip.B.mean.toFixed(1),
                "subjects",
                Object.keys(result.result.byRole).join(" "),
              );
              checkpoint();
            }
        }
        log.after = await page.evaluate(() => window.rig.close());
      }
      log.requests = await page.evaluate(() => {
        const entries = [
          ...performance.getEntriesByType("navigation"),
          ...performance.getEntriesByType("resource"),
        ].filter((r) => r.name.startsWith(location.origin + "/"));
        return entries.map((r) => ({
          path: new URL(r.name).pathname,
          ms: r.duration,
          raw: r.decodedBodySize,
          encoded: r.encodedBodySize,
          transfer: r.transferSize,
        }));
      });
      check(!log.errors.length, "Page errors " + JSON.stringify(log.errors));
      checkpoint();
      await context.close();
    }
  }
  report.end = new Date().toISOString();
  checkpoint();
} finally {
  await browser.close();
  srv.close();
}
