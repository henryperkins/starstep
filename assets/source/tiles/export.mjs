// Lossless CPU export of the existing STARSTEP brushes. This command
// opens a blank page in a new session. No game or save is opened.
import { spawnSync } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../../../", import.meta.url);
const mode = process.argv[2] ?? "--check";
assert.ok(["--create", "--check"].includes(mode));
const hash = a => createHash("sha256").update(a).digest("hex");
const read = file => readFileSync(new URL("docs/preproduction/specimens/" + file, root), "utf8").replaceAll("\r\n", "\n");
const moduleURL = source => "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const atlas = moduleURL(read("moss-study/atlas.mjs"));
const landscape = moduleURL(read("moss-study/landscape.mjs").replace('"./atlas.mjs"', JSON.stringify(atlas)));
// Only the local limestone and timber functions are evaluated. Do not
// import the unused Three mesh exporter or the earlier material registry.
const meadow = moduleURL(read("meadow-pass/materials.mjs")
  .replace('import { paints as previous } from "../field-study/paint.mjs";', 'const previous = {};')
  .replace('import * as THREE from "three";', ''));
const session = "starstep-tiles-" + randomBytes(8).toString("hex");
const cli = process.env.AGENT_BROWSER || "agent-browser";
const chrome = process.env.CHROME_PATH;
function run(args, input) {
  const result = spawnSync(cli, ["--json", "--session", session, ...args], {
    windowsHide: true, timeout: 90000, input, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(String(result.error ?? result.stderr) + result.stdout.slice(0, 1000));
  const reply = JSON.parse(result.stdout);
  assert.ok(reply.success);
  return reply.data;
}
const rows = [];
try {
  run([...(chrome ? ["--executable-path", chrome] : []),
    "--args", "--disable-accelerated-2d-canvas,--no-first-run", "open", "about:blank"]);
  const data = run(["eval", "--stdin"], `(async () => {
    const { paint } = await import(${JSON.stringify(atlas)});
    const { bank, sod } = await import(${JSON.stringify(landscape)});
    const { revised } = await import(${JSON.stringify(meadow)});
    const result = {};
    for (const [key, brush] of Object.entries({ limestone: revised.limestone, timber: revised.timber, bank, orchard: paint, sod, grain: revised.grain })) {
      const source = brush();
      if (source.width !== 512 || source.height !== 512) throw Error(key);
      const color = tile => tile.getContext('2d').getImageData(0, 0, 512, 512).data;
      const original = color(source);
      const encoded = source.toDataURL("image/webp", 1);
      const image = new Image();
      image.src = encoded;
      await image.decode();
      const copy = document.createElement("canvas");
      copy.width = copy.height = 512;
      copy.getContext("2d").drawImage(image, 0, 0);
      const pixels = color(copy);
      if (!original.every((value, i) => value === pixels[i])) throw Error("Lossy export of " + key);
      result[key] = encoded;
    }
    return { result, system: navigator.userAgent };
  })()`).result;
  console.log(data.system);
  for (const [key, encoded] of Object.entries(data.result)) {
    assert.match(encoded, /^data:image\/webp;base64,/);
    const bytes = Buffer.from(encoded.split(",")[1], "base64");
    const path = "src/game/art/assets/brush-" + key + ".webp";
    const file = new URL(path, root);
    // A browser can put a color profile before the lossless image.
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    const chunks = [];
    for (let offset = 12; offset < bytes.length;) {
      const length = bytes.readUInt32LE(offset + 4);
      chunks.push(bytes.subarray(offset, offset + 4).toString());
      offset += 8 + length + length % 2;
      assert.ok(offset <= bytes.length);
    }
    assert.ok(chunks.includes("VP8L") && !chunks.includes("VP8 "));
    if (mode === "--create") assert.ok(!existsSync(file), "Keep the existing export in " + path);
    rows.push({ key, file, bytes });
  }
  assert.equal(rows.length, 6);
} finally {
  run(["close"]);
}
for (const { key, file, bytes } of rows) {
  if (mode === "--create") writeFileSync(file, bytes, { flag: "wx" });
  assert.equal(hash(readFileSync(file)), hash(bytes), "Different " + key + " pixels or encoder");
  console.log(key, bytes.length, hash(bytes));
}
