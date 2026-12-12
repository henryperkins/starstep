import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import { notes } from "./notes.mjs";
import { rootOf } from "../evidence.mjs";
import { check } from "../protocol.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const source = (n) => readFileSync(join(here, n), "utf8");
const template = source("template.html"),
  style = source("style.css"),
  viewer = source("viewer.js");
const metric = (label, obj) => [label, obj?.A?.mean ?? null, obj?.B?.mean ?? null];
function describe(c) {
  const f = c.frames.A;
  const { heroRect, byRole: r, edge, soil } = c.result;
  const { pitch, yaw, player } = f.pose;
  const details = [metric("Pip brightness", r.pip), metric("Pip outline contrast", edge)];
  if (r.tablet) {
    const { A, B } = r.tablet;
    details.push(["Leaf panel range · p95 − p05", A.p95 - A.p05, B.p95 - B.p05]);
  } else if (["deck", "slide", "dive"].includes(c.id))
    details.push(metric("Timber brightness", r.timber));
  else if (c.id === "light") details.push(metric("Grass brightness", r.meadow));
  else details.push(metric("Turf edge contrast", soil));
  const { x, y, z } = f.camera.eye;
  return {
    view: f.profile.viewport,
    buffer: f.profile.buffer,
    hero: heroRect,
    position: [player.x, player.y, player.z],
    action: player.action,
    eye: [x, y, z],
    angles: [yaw, pitch],
    distance: f.camera.eyeDist,
    fov: f.camera.fov,
    sun: f.lights.lighting[1].position,
    shadow: f.profile.shadowMap[0],
    tick: c.input.tick ?? null,
    trace: c.input.route ? c.input.route + " · tick " + c.input.tick : "Fixed pose",
    calls: f.draw.calls,
    triangles: f.draw.triangles,
    metrics: details,
    soil: metric("Turf edge", soil),
    hud: !!c.hud,
  };
}
export function publish(root, compact) {
  const read = (...p) => readFileSync(join(root, ...p));
  const manifest = JSON.parse(read("visual", "manifest.json"));
  const data = { notes, cases: {} };
  if (compact) data.embedded = {};
  let css = style;
  if (compact)
    for (const font of ["outfit", "baloo2"]) {
      const path = "Device/assets/" + font + ".woff2";
      css = css.replaceAll(path, "data:font/woff2;base64," + read(path).toString("base64"));
    }
  for (const run of manifest.runs) {
    if (compact && run.profile !== "landscape") continue;
    for (const c of run.cases) {
      const path = rootOf(run.profile, c);
      check(notes[c.fit ? "fit" : "signed"][c.id], "Missing observation " + path);
      data.cases[path] = describe(c);
      if (compact)
        for (const file of ["A", "B", "bounds"]) {
          data.embedded[path + "/" + file] =
            "data:image/png;base64," + read("visual", path, file + ".png").toString("base64");
        }
    }
  }
  check(Object.keys(data.cases).length === (compact ? 15 : 45), "Incomplete visual results");
  const html = template
    .replace("/*STYLE*/", () => css)
    .replace("/*DATA*/", () => JSON.stringify(data).replaceAll("<", "\\u003c"))
    .replace("/*VIEWER*/", () => viewer);
  check(
    !html.includes("/*DATA*/") &&
      html.includes("Camera, lighting and pose") &&
      html.includes("matchMedia"),
    "Incomplete template",
  );
  const license = compact
    ? ["baloo2", "outfit"]
        .map((name) => read("Device/assets/" + name + ".txt").toString("utf8"))
        .join("\n")
    : "";
  writeFileSync(
    join(root, compact ? "Portable.html" : "Review.html"),
    compact
      ? html.replace(
          "</body>",
          () =>
            '<script type="text/plain" id="font-license">' +
            license.replaceAll("<", "&lt;") +
            "</script></body>",
        )
      : html,
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] || join(here, "../.."));
  publish(root, false);
  publish(root, true);
}
