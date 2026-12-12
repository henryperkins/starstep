// Self-contained HTML and print views of the exact same capture.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const dir = fileURLToPath(new URL(".", import.meta.url)),
  out = resolve(process.argv[2]);
const read = (key) => readFileSync(join(out, key));
const { hashes, outputs, runs } = JSON.parse(read("report.json"));
const { patrol } = runs.find((r) => r.orientation === "portrait");
assert(patrol.entry.inside && patrol.firstCrop > 305 && patrol.firstReturn > patrol.firstCrop);
for (const [root, items] of [
  [dir, hashes],
  [out, outputs],
]) {
  for (const [file, sum] of Object.entries(items)) {
    assert.equal(
      createHash("sha256")
        .update(readFileSync(resolve(root, file)))
        .digest("hex"),
      sum,
      file,
    );
  }
}
const mr = (id, mode = "study", view = "desktop") => "ART-MR-V" + id + "-" + view + "-" + mode;
const shots = {
  face: "study-portrait-front",
  trees: "ART-MR-V04-orchard",
  scale: "ART-MR-V01-scale",
  edge0: mr("02-edge", "before"),
  edge: mr("02-edge"),
  entry: mr("01-entry"),
  prior: mr("01-entry", "before"),
  hud: mr("01-entry", "study-HUD"),
  rest: mr("01-rest"),
  phone: mr("01-entry", "study-HUD", "portrait"),
  landing: mr("01-t275", "study", "portrait"),
  exit: mr("01-t365", "study", "portrait"),
  hedgeAll: mr("04-hedge", "all"),
  hedge: mr("04-hedge"),
  returnAll: mr("04-return", "all"),
  return: mr("04-return"),
  hit: "ART-PIP-V05-stomp-375-desktop-study-HUD",
  hurt: "ART-PIP-V05-hurt-372-desktop-study-HUD",
  trail: mr("08-604", "study-HUD", "landscape"),
};
for (let angle = 0; angle < 360; angle += 15) {
  shots["new" + angle] = "ART-MR-V01-moss-" + angle;
  shots["old" + angle] = "ART-MR-V01-prior-" + angle;
}
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
  args: ["--disable-webgl"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 1110 }, offline: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  const images = {};
  for (const [key, name] of Object.entries(shots)) {
    const file = name + ".png";
    assert(outputs[file], file);
    images[key] = await page.evaluate(
      async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, 1440 / image.width);
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.93);
      },
      "data:image/png;base64," + read(file).toString("base64"),
    );
  }
  const clip = "data:video/mp4;base64," + read("Encounters.mp4").toString("base64");
  const html = readFileSync(join(dir, "review.html.in"), "utf8").replace("/* payload */ {}", () =>
    JSON.stringify({ images, patrol, clip }),
  );
  const decode = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
  await page.setContent(html);
  await decode();
  const summary = await page.evaluate(async () => {
    const film = document.querySelector("video");
    if (film.error) throw Error(film.error.message);
    if (!film.readyState)
      await new Promise((ok, fail) => {
        film.onloadedmetadata = ok;
        film.onerror = fail;
      });
    film.currentTime = 3.2;
    await new Promise((ok) => {
      film.onseeked = ok;
    });
    return [
      film.videoWidth,
      film.videoHeight,
      film.duration,
      document.querySelectorAll("section").length,
    ];
  });
  console.log("Film and sheets", summary);
  assert.equal(summary[0], 1696);
  assert.equal(summary[1], 642);
  assert.equal(summary[3], 5);
  for (const width of [360, 390, 768, 844, 1152, 1360]) {
    await page.setViewportSize({ width, height: 1110 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      "overflow at " + width,
    );
  }
  await page.evaluate(async () => {
    const $ = (s) => document.querySelector(s);
    const slider = $("#angle");
    for (let i = 0; i < 360; i += 15) {
      slider.value = i;
      slider.dispatchEvent(new Event("input"));
      await Promise.all([$("#old").decode(), $("#revised").decode()]);
      if ($("#old").src !== images["old" + i] || $("#revised").src !== images["new" + i])
        throw Error("angle " + i);
    }
    for (const group of ["angle", "view", "phone"]) {
      for (const button of document.querySelectorAll("[data-" + group + "]")) {
        button.click();
        if (button.getAttribute("aria-pressed") !== "true") throw Error(group);
        if (group !== "angle") {
          const img = $(group === "view" ? "#entry" : "#phone");
          await img.decode();
          if (img.src !== images[button.dataset[group]]) throw Error("view " + group);
        }
      }
    }
    for (const button of document.querySelectorAll("[data-gray]")) {
      button.click();
      if (getComputedStyle(button.closest("section").querySelector("img")).filter === "none")
        throw Error("grayscale");
      button.click();
    }
    $('[data-angle="0"]').click();
    $('[data-view="entry"]').click();
    $('[data-phone="phone"]').click();
  });
  await decode();
  assert.deepEqual(errors, []);
  await page.emulateMedia({ media: "print" });
  const margins = await page.evaluate(() =>
    [...document.querySelectorAll("section")].map((s) => {
      const foot = s.querySelector("footer");
      const boxes = [...s.children]
        .filter((c) => c !== foot)
        .map((c) => c.getBoundingClientRect().bottom);
      return Math.floor(foot.getBoundingClientRect().top - Math.max(...boxes));
    }),
  );
  console.log("Print clearance", margins);
  assert(margins.every((n) => n > 7));
  writeFileSync(join(out, "Moss.html"), html);
  await page.pdf({ path: join(out, "Moss.pdf"), preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}
