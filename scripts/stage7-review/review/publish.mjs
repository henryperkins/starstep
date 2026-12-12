// Make a local reader from verified PNGs. The embedded data contains no editable decisions.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkedInput, hash, runtime } from "../../stage7-arrival/checks.mjs";
import { verify } from "../verify.mjs";
import { here } from "../sources.mjs";

assert.ok(process.argv[2], "Supply the assembled Decisions directory");
const root = resolve(process.argv[2]);
const read = (f) => JSON.parse(readFileSync(join(root, f)));
const source = (f) => readFileSync(join(here, "review", f), "utf8");
const decision = read("meadow-reference.json");
const reference = read("Reference/manifest.json");
const status = verify(join(root, "Reference"), join(root, "Inputs"), decision);
assert.equal(status.status, "conditional");
assert.deepEqual(status, read("Verification.json"));
assert.deepEqual(reference.outputs, read("Checks/repeat.json").outputs);
const register = read("asset-inventory.json");
assert.equal(register.geometryRevision, runtime);
const decisions = [...register.m2, ...register.gaps].map((r) => {
  assert.equal(r.approval.status, "approved");
  return { id: r.id ?? r.handle, decision: r.approval.disposition, note: r.approval.note };
});
assert.equal(new Set(decisions.map((d) => d.id)).size, 62);
const touch = read("Touch/manifest.json");
assert.equal(touch.runtime, runtime);
assert.equal(touch.inspector, hash(readFileSync(join(here, "touch/inspect.mjs"))));
assert.equal(touch.kitSha256, read("Software-check.json").kitHashes.touch);
for (const [f, h] of Object.entries(touch.outputs)) checkedInput(join(root, "Touch"), f, h);

const name = (variant, hud = false) => "Reference/" + variant[hud ? "hudFile" : "file"];
const arrival = {},
  miss = {};
const lens = (c) => ({ distance: c.eyeDist, eye: [c.eye.x, c.eye.y, c.eye.z] });
for (const run of reference.runs) {
  arrival[run.label] = run.frames.map(({ tick, variants: { A, graybox }, shared }) => ({
    tick,
    ...lens(shared.camera),
    coin: A.coinSightline,
    critter: A.critter.inside,
    files: [
      [name(graybox), name(A)],
      [name(graybox, true), name(A, true)],
    ],
  }));
}
for (const [key, v] of Object.entries(touch.profiles)) {
  const data = read("Touch/" + v.details);
  miss[key] = data.series
    .filter((row) => row.tick >= 609 && row.tick <= 614)
    .map((row) => ({
      tick: row.tick,
      ...lens(row.shared.camera),
      pixels: [row.graybox.disc.outsideHud, row.A.disc.outsideHud],
      clear: [row.A.patch.beforeHud, row.A.patch.visible],
      files: [["Touch/" + row.graybox.image, "Touch/" + row.A.image]],
    }));
  assert.deepEqual(
    miss[key].map((f) => f.tick),
    [609, 610, 611, 612, 613, 614],
  );
}
const dataset = JSON.stringify({ arrival, miss, decisions, d8: decision.d8 }).replaceAll(
  "<",
  "\\u003c",
);
const page = source("template.html")
  .replace("/* STYLE */", () => source("review.css"))
  .replace("/* VIEWER */", () => source("viewer.js"))
  .replace("{{DATA}}", () => dataset);
writeFileSync(join(root, "Review.html"), page, { flag: "wx" });
console.log("Review.html", hash(page));
