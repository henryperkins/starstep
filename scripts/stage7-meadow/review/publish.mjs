// Both editions use the same records. Only media transport differs.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { checkedInput, hash } from "../../stage7-arrival/checks.mjs";
import { verify } from "../verify.mjs";
import { notes } from "./audit.mjs";
import { group, shots, sizes } from "../routes.mjs";

const [root, cache, portable] = process.argv.slice(2).map((x) => resolve(x));
const here = dirname(fileURLToPath(import.meta.url));
const source = (f) => readFileSync(join(here, f), "utf8");
const { m, runs, result } = verify(root);
notes(runs);
const frames = {},
  registry = {},
  embedded = {};
const file = (path) => {
  const sha = m.outputs[path];
  assert.ok(sha, "Missing source " + path);
  registry[path] = sha;
  if (!(sha in embedded)) {
    const data = readFileSync(join(cache, sha + ".webp"));
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    embedded[sha] = "data:image/webp;base64," + data.toString("base64");
  }
  return path;
};
const xyz = ({ x, y, z }) => [x, y, z];
function item(f, route, label) {
  const { shared, landmarks, tick } = f;
  const { player: p, camera: c, pose } = shared;
  const options = { ...f.views, ...(f.native ? { graybox: f.native } : {}) };
  const views = Object.fromEntries(
    Object.entries(options).map(([key, v]) => {
      const { index, samples, visible, beforeHud } = v.patch;
      return [
        key,
        {
          raw: file(v.file),
          hud: file(v.hud),
          grid: { index, samples, visible, beforeHud },
          disc: v.disc,
          inside: v.hero?.inside,
          pickup: v.pickup,
          nextCoin: v.nextCoin,
        },
      ];
    }),
  );
  const { roots, top, landing, launchEdge, launchStripe, destination } = landmarks;
  let marks;
  if (route === "coins") marks = {};
  else if (route === "timber" || route === "miss")
    marks = { landing, launchEdge, launchStripe, destination };
  else if (route === "summit") marks = { roots: roots.slice(2, 3), edge: [top[3][0], top[3][3]] };
  else marks = { roots: roots.slice(0, 2), edge: [top[5][0], top[5][3]] };
  return {
    group: group(route, label),
    route,
    tick,
    name: shots[route][tick],
    marks,
    views,
    position: xyz(p),
    support: p.support,
    health: p.health,
    action: p.action,
    mode: p.mode,
    coins: p.coins,
    found: p.durableFound,
    input: f.input,
    eye: xyz(c.eye),
    look: xyz(c.look),
    distance: c.eyeDist,
    camYaw: pose.camYaw,
    pitch: pose.pitch,
    fov: c.fov,
    state: f.stateHash,
    save: shared.save,
  };
}
for (const [label, sessions] of Object.entries(runs)) {
  frames[label] = {};
  for (const route of Object.keys(shots)) {
    frames[label][route] = sessions[route].frames
      .filter((f) => f.key)
      .map((f) => item(f, route, label));
    assert.deepEqual(
      frames[label][route].map((i) => i.tick),
      Object.keys(shots[route]).map(Number),
    );
  }
}
assert.equal(Object.keys(registry).length, result.pngs);
const buffers = Object.fromEntries(
  Object.entries(runs).map(([k, r]) => [k, r.hedge.settings.buffer]),
);
const data = {
  frames,
  registry,
  sizes,
  buffers,
  revision: m.runtime,
  art: m.artRevision,
  counts: m.guide.counts,
};
const movie = readFileSync(join(root, "Motion.mp4"));
const ledger = JSON.parse(readFileSync(join(root, "motion.json")));
const movieMeta = { sha: hash(movie), duration: Number(ledger.media.duration) };
const licenses = ["outfit", "baloo2"].map((name) =>
  readFileSync(join(root, "fonts", name + ".txt"), "utf8"),
);
const typefaces = Object.entries(m.fontHashes)
  .map(([n, d]) => {
    const family = n.includes("baloo") ? "Baloo" : "Outfit";
    const font = checkedInput(join(root, "fonts"), n, d).toString("base64");
    return (
      "@font-face{font-family:" +
      family +
      ";src:url(data:font/woff2;base64," +
      font +
      ') format("woff2");font-weight:100 900;font-display:swap}'
    );
  })
  .join("\n");
const asJson = (o) => JSON.stringify(o).replaceAll("<", "\\u003c");
for (const inline of [false, true]) {
  const media = inline ? embedded : null;
  const video = inline ? "data:video/mp4;base64," + movie.toString("base64") : "Motion.mp4";
  const values = {
    STYLES: typefaces + source("style.css"),
    APP: source("viewer.js"),
    RECORDS: asJson({ ...data, inline, licenses, movieMeta }),
    MEDIA: asJson(media),
    VIDEO: video,
  };
  const slots = new Set(Object.keys(values));
  const doc = source("template.html").replace(/\{\{([A-Z]+)\}\}/g, (_, key) => {
    assert.ok(slots.delete(key), "Unexpected or repeated template slot " + key);
    return values[key];
  });
  assert.equal(slots.size, 0, "Review template is missing " + Array.from(slots).join(", "));
  writeFileSync(inline ? portable : join(root, "Review.html"), doc);
  console.log(inline ? "Portable" : "PNG", doc.length, Object.keys(registry).length, "images");
}
