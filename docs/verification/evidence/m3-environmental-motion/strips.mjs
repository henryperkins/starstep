// Contact sheets across one gust, for looking at rather than counting.
//   node strips.mjs <server url> <out folder> <tag> [query] [names,to,draw]
import { writeFileSync } from "node:fs";
import { enter, open } from "./stage.mjs";

const [url, folder, tag, query = "", only = ""] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset: "balanced", width: 800, height: 500, query });
const gust = [0, 0.8, 1.6, 2.4, 3.2, 4.0].map(d => 20 + d);
const sheets = {
  "lawn-and-gate": { course: "keep", eye: [-5.2, 1.1, 1.2], target: [-7.4, 0.55, -4.6], fov: 40, times: gust },
  "star-banner": { course: "keep", eye: [5.3, 4.6, -6.6], target: [5.3, 4.35, -11.5], fov: 40, times: gust },
  "gate-banner": { course: "keep", eye: [-8, 1.75, -4.9], target: [-8, 1.65, -9.3], fov: 44, times: gust },
  // Along the wall, where a hem that reached the stone would show.
  "crown-gate-side": { course: "keep", eye: [13.1, 1.5, -4.25], target: [14.85, 1.5, -5.25], fov: 46, times: gust },
  "tower-flag": { course: "keep", mesh: "skykeep-pennant", away: [-0.2, 0.1, 3.6], fov: 40, times: gust },
  "clouds": { course: "keep", eye: [0, 5, 10], target: [0, 11, -40], fov: 55, times: [5, 65, 125] },
  "simple-sky": { course: "keep", eye: [0, 5, 10], target: [0, 11, -40], fov: 55, times: [5, 65, 125], plain: true },
  "ring-vapor": { course: "clouds", eye: [6, 6, 4], target: [-2, -1, -20], fov: 55, times: [5, 9, 13] },
};
for (const [name, sheet] of Object.entries(sheets)) {
  if (only && !only.split(",").includes(name)) continue;
  if (page.course !== sheet.course) { await enter(page, sheet.course); page.course = sheet.course; }
  const data = await page.evaluate(({ mesh, away, eye, target, fov, times, plain }) => {
    const s = window.stage, src = s.world.renderer.domElement;
    if (mesh) {
      const o = s.meshes(new RegExp("^" + mesh + "$"))[0], p = o.getWorldPosition(new o.position.constructor()).toArray();
      eye = p.map((v, i) => v + away[i]);
      target = [p[0] + 0.45, p[1] - 0.12, p[2]];
    }
    s.horizon(!plain);
    const camera = s.look(eye, target, fov), w = 520, h = Math.round(w * src.height / src.width);
    const sheet = document.createElement("canvas");
    sheet.width = w * 3; sheet.height = h * Math.ceil(times.length / 3);
    const c = sheet.getContext("2d");
    times.forEach((t, i) => {
      s.at(t); s.shot(camera);
      const x = i % 3 * w, y = Math.floor(i / 3) * h;
      c.drawImage(src, x, y, w, h);
      c.fillStyle = "#000b"; c.fillRect(x, y, 62, 19);
      c.fillStyle = "#fff"; c.font = "13px sans-serif"; c.fillText((t - times[0]).toFixed(1) + " s", x + 6, y + 14);
    });
    return sheet.toDataURL("image/jpeg", 0.86);
  }, sheet);
  writeFileSync(`${folder}/${name}-${tag}.jpg`, Buffer.from(data.split(",")[1], "base64"));
}
console.log(tag, "sheets", only || Object.keys(sheets).length, "problems", problems.length, problems.slice(0, 2));
await browser.close();
