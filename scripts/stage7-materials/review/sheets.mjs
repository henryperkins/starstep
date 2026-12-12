// Offline proof sheets. CSS viewports display the archived desktop PNGs.
// No alternate camera, grading, new lights, pixel retouching or art repaint.
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { check } from "../protocol.mjs";
const { values: v } = parseArgs({
  options: { root: { type: "string" }, game: { type: "string" } },
});
check(v.root && v.game, "--root <evidence> --game <signed checkout>");
const root = resolve(v.root);
const { chromium } = createRequire(join(resolve(v.game), "package.json"))("playwright");
const pane = (scope, shot, mode, width, height, cx, cy, sourceWidth, overlay = false) => {
  const dx = cx - sourceWidth / 2,
    ratio = width / sourceWidth,
    dy = cy - height / (2 * ratio);
  check(
    dx >= 0 && dx + sourceWidth <= 1920 && dy >= 0 && dy + height / ratio <= 1080,
    "Crop outside " + shot,
  );
  const path = "visual/desktop/" + scope + "/" + shot + "/";
  const img = (name) =>
    '<img alt="" src="' +
    path +
    name +
    '.png" style="width:' +
    1920 * ratio +
    "px;left:" +
    -dx * ratio +
    "px;top:" +
    -dy * ratio +
    'px">';
  return (
    '<div class="frame" style="width:' +
    width +
    "px;height:" +
    height +
    'px">' +
    img(mode) +
    (overlay ? img("bounds") : "") +
    "</div>"
  );
};
const halves = (cb) =>
  "<section>" +
  ["A", "B"].map((m) => '<div class="half">' + cb(m) + "</div>").join("") +
  "</section>";
const titles = () =>
  halves(
    (m) =>
      '<div class="tag ' +
      m +
      '"><b>' +
      m +
      "</b><strong>" +
      (m === "A" ? "Toon" : "Matte") +
      "</strong><span>" +
      (m === "A" ? "Signed gradient" : "Standard material · zero metalness") +
      "</span></div>",
  );
const brand = readFileSync(join(root, "Review.html"), "utf8").match(
  /<symbol id="leaf"[^>]*>([\s\S]*?)<\/symbol>/,
)[1];
function article(title, eyebrow, description, contents, foot) {
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><style>' +
    "@font-face{font-family:Outfit;src:url(Device/assets/outfit.woff2);font-weight:100 900}" +
    "@font-face{font-family:Baloo;src:url(Device/assets/baloo2.woff2);font-weight:400 800}" +
    "*{box-sizing:border-box;margin:0}body{width:1600px;padding:44px 48px 37px;font:400 23px/1.35 Outfit;background:#f8f5ec;color:#243d39}" +
    "header,section,.tag,.strip,footer,.brand{display:flex;align-items:center;justify-content:space-between}header{padding-bottom:27px;border-bottom:2px solid #dcd9cb}" +
    ".brand{font:700 41px/1 Baloo;color:#174f46;letter-spacing:-2px;justify-content:start;gap:10px;margin-bottom:10px}.brand svg{width:44px;height:44px}" +
    ".brand span{font:600 18px/1.15 Outfit;text-transform:uppercase;letter-spacing:2px;color:#985043;padding-left:20px;margin-left:10px;border-left:2px solid #dcd9cb}" +
    "h1,h2{font:700 65px/1.04 Baloo;letter-spacing:-2.2px;color:#174f46}h2{font-size:34px;letter-spacing:-.9px;margin:23px 0 8px}" +
    "header p{width:570px;font-size:24px;line-height:1.4;color:#405d55}" +
    "section{gap:24px;align-items:start}.half{width:740px;flex:none}.tag{padding:20px 0 14px;justify-content:start;gap:11px;font-size:30px;color:#144e43}" +
    ".tag b{width:42px;height:42px;display:grid;place-items:center;border-radius:11px;background:#174f46;color:white;font-size:25px}" +
    ".tag.B b{background:#a64030}.tag.B{color:#a64030}.tag strong{font-weight:650}.tag span{font-size:21px;margin-left:auto;color:#526761}" +
    ".frame{position:relative;overflow:hidden;border-radius:13px;background:#e5e4d9}.frame img{display:block;position:absolute;height:auto}" +
    ".cap{font-size:21px;font-weight:550;margin:10px 0 0;color:#354e48}.strip{gap:10px;margin-top:20px}.strip .cap{text-align:center}" +
    ".rule{border-top:2px solid #dcd9cb;margin-top:22px}" +
    "footer{font-size:20px;gap:20px;color:#51655e;margin-top:26px;padding-top:21px;border-top:2px solid #dcd9cb}footer strong{font-size:23px;font-weight:600;color:#16483f}" +
    '</style><body><header><div><div class="brand"><svg viewBox="0 0 46 46">' +
    brand +
    "</svg>Starstep <span>" +
    eyebrow +
    "</span></div><h1>" +
    title +
    "</h1></div><p>" +
    description +
    "</p></header>" +
    contents +
    "<footer>" +
    foot +
    "</footer></body></html>"
  );
}
const detail = (m, id, label, x, y, span) =>
  "<div>" + pane("signed", id, m, 240, 263, x, y, span) + '<p class="cap">' + label + "</p></div>";
const primary = article(
  "Toon or matte?",
  "Art–02 &nbsp; / &nbsp; 61adf95",
  "The approved Pip and the same painted surfaces under identical lighting. Every pair shares the signed geometry, camera and pose.",
  titles() +
    halves(
      (m) =>
        pane("signed", "crown", m, 740, 416, 960, 540, 1920) +
        '<p class="cap">Meadow Rise &nbsp; · &nbsp; First terrace</p>' +
        '<div class="strip">' +
        detail(m, "light", "Pip in daylight", 960, 602, 298) +
        detail(m, "deck", "M07 timber", 948, 708, 664) +
        detail(m, "gate", "G1 at Skykeep", 960, 401, 661) +
        "</div>" +
        pane("signed", "wall", m, 740, 253, 966, 597, 1040).replace(
          'class="frame" style="',
          'class="frame" style="margin-top:20px;',
        ) +
        '<p class="cap">M01 wall &nbsp; · &nbsp; Pip outline contrast ' +
        (m === "A" ? "59.7" : "40.8") +
        " / 255</p>",
    ),
  "<strong>Keep toon as the working default.</strong><span>Matched desktop crops &nbsp; / &nbsp; SwiftShader &nbsp; / &nbsp; Physical testing and owner decision open</span>",
);
const comparisonRow = (scope, shot, width, cx, cy, height, title, overlay = false) =>
  "<h2>" +
  title +
  "</h2>" +
  halves((m) => pane(scope, shot, m, 740, height, cx, cy, width, overlay));
const fit = article(
  "Fitted surface study",
  "Art–02 &nbsp; / &nbsp; Separate geometry",
  "Archived study meshes sit on the same signed collision. Each row changes only the finish. These images are excluded from the signed material result.",
  titles() +
    comparisonRow(
      "fit",
      "crown",
      1332,
      960,
      543,
      300,
      "M00 and M01 &nbsp; / &nbsp; Flush crown and soil",
    ) +
    comparisonRow(
      "fit",
      "deck",
      1048,
      949,
      715,
      420,
      "M07 &nbsp; / &nbsp; Boards within the 2.4 × 2.4 landing",
    ) +
    comparisonRow(
      "fit",
      "gate",
      870,
      960,
      384,
      582,
      "G1 &nbsp; / &nbsp; Opaque leaf and name tablet",
    ),
  "<strong>Study only</strong><span>Signed camera, collision and lights &nbsp; / &nbsp; Same approved Pip &nbsp; / &nbsp; 61adf95</span>",
);
const collision = article(
  "Contact and clearance",
  "Art–02 &nbsp; / &nbsp; 61adf95",
  "Cyan marks the signed solids. Pink shows the player box. The yellow cross marks the landing surface. Both finishes preserve the recorded pose.",
  titles() +
    comparisonRow(
      "signed",
      "wall",
      780,
      966,
      591,
      336,
      "M01 &nbsp; / &nbsp; Side contact reaches 0.050 units into the wall",
      true,
    ) +
    comparisonRow(
      "signed",
      "land",
      1000,
      960,
      600,
      335,
      "Tick 416 &nbsp; / &nbsp; The signed stride lifts the soles by 0.039 units",
      true,
    ) +
    comparisonRow(
      "signed",
      "slide",
      870,
      890,
      647,
      371,
      "Tick 2349 &nbsp; / &nbsp; Paw and cuff reach 0.043 units into M07",
      true,
    ),
  "<strong>Static sculpt · no rig</strong><span>Character pose review remains open &nbsp; / &nbsp; No adjustment to supports, camera or player position</span>",
);
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 600 },
    deviceScaleFactor: 1,
  });
  let html;
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url()),
      file = u.pathname.slice(1);
    check(u.hostname === "proof.invalid", "External request");
    if (file.endsWith(".html"))
      return route.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
    check(
      /^(visual\/desktop\/(signed|fit)\/[a-z]+\/(A|B|bounds)\.png|Device\/assets\/(baloo2|outfit)\.woff2)$/.test(
        file,
      ),
      "Unknown sheet input " + file,
    );
    return route.fulfill({ path: join(root, file) });
  });
  for (const [name, markup] of Object.entries({
    Comparison: primary,
    Study: fit,
    Contact: collision,
  })) {
    html = markup;
    await page.goto("http://proof.invalid/" + name + ".html");
    const [w, h] = await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
      if (!document.fonts.check("700 24px Baloo") || !document.fonts.check("400 21px Outfit"))
        throw Error("Missing fonts");
      return [document.documentElement.scrollWidth, document.documentElement.scrollHeight];
    });
    check(w === 1600 && !errors.length, "Unexpected sheet overflow " + errors);
    await page.screenshot({
      path: join(root, name + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    console.log(name, w, h);
  }
} finally {
  await browser.close();
}
