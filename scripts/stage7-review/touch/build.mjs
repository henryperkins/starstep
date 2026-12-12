// Self-contained mobile review. Its own static host keeps assets away from the timed kit.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkedInput, hash } from "../../stage7-arrival/checks.mjs";
import { json, sources } from "../sources.mjs";

const args = process.argv.slice(2);
assert.equal(args.length, 4, "Supply SIGNED ART STAGE7 NEW_DIR");
const [game, art, evidence, out] = args.map((n) => resolve(n));
const input = sources(game, art, evidence);
const { provenance, tool, meadow, fonts } = input;
tool("touch/build.mjs");
const device = join(evidence, "Materials/Device");
const f = "replays/miss.json";
const replay = JSON.parse(checkedInput(join(evidence, "Meadow"), f, meadow.outputs[f]));
assert.ok(replay.startSave === null && replay.tickInputs.length === 654);
assert.ok(replay.tickInputs.every((r) => Object.keys(r).length === 1 && Array.isArray(r.keys)));
const keys = replay.tickInputs.map((r) => r.keys);
const renderer = await input.bundle("bake.mjs", {
  "bake.mjs":
    'import { coinFace } from "./meadow-pass/materials.mjs"; export function stamp(){return coinFace().toDataURL();}',
});
const browser = await input.deps("playwright").chromium.launch({ args: meadow.browser.flags });
let gold;
try {
  assert.equal(browser.version(), meadow.browser.chromium);
  const page = await browser.newPage();
  await page.addScriptTag({ content: renderer });
  const stamp = await page.evaluate(() => window.MeadowReview.stamp());
  gold = Buffer.from(stamp.split(",")[1], "base64");
  assert.equal(hash(gold), meadow.paintHashes.coin);
} finally {
  await browser.close();
}
const files = { "Pip.glb": input.pip, "Orchard.glb": input.orchard, "gold.png": gold };
for (const role of ["meadow", "sod", "bank", "timber", "grain"])
  files[role + ".png"] = checkedInput(device, "assets/" + role + ".png", meadow.paintHashes[role]);
const { runtime, study, freezeHash } = provenance;
const pins = {
  runtime,
  study,
  freezeHash,
  freeze: input.freeze,
  routeSha256: meadow.outputs[f],
  replayDigest: meadow.reference.miss.digest,
  assets: Object.fromEntries(Object.entries(files).map(([n, b]) => [n, hash(b)])),
};
const modules = {
  "session.mjs":
    "export const pins=" + JSON.stringify(pins) + ",keys=" + JSON.stringify(keys) + ";",
  "sightlines.mjs": tool("../stage7-meadow/sightlines.mjs", meadow.toolHashes["sightlines.mjs"]),
  "look.mjs": 'export { requireThat } from "./original.mjs";',
};
for (const name of ["engine.mjs", "paint.mjs", "client.mjs"]) modules[name] = tool("touch/" + name);
const app = await input.bundle("client.mjs", modules);
const payloads = {
  "index.html": tool("touch/index.html"),
  "trial.css": tool("touch/trial.css"),
  "lab.js": app,
  "serve.mjs": tool("../stage7-materials/serve.mjs"),
  "Notices.txt": readFileSync(join(device, "Notices.txt"), "utf8").replace(
    "ART-02 local measurement client",
    "Meadow touch review",
  ),
};
for (const [n, b] of Object.entries({ ...files, ...fonts })) payloads["assets/" + n] = b;
for (const n of ["baloo2.txt", "outfit.txt"])
  payloads["assets/" + n] = readFileSync(join(device, "assets", n));
input.verify();
mkdirSync(out);
mkdirSync(join(out, "assets"));
const outputs = {};
for (const [n, b] of Object.entries(payloads)) {
  writeFileSync(join(out, n), b, { flag: "wx" });
  outputs[n] = hash(b);
}
writeFileSync(
  join(out, "build.json"),
  json({ ...provenance, routeSha256: pins.routeSha256, outputs }),
  { flag: "wx" },
);
console.log("Touch review", outputs["lab.js"]);
