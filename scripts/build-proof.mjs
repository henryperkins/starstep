import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { previewOutput } from "./game-build.mjs";
import { isMainModule, projectRoot } from "./with-app-env.mjs";

const json = file => JSON.parse(readFileSync(file, "utf8"));
const stamp = "static/starstep-build.json";
const receipt = root => join(root, "node_modules/.nitro/starstep-integrated.json");
export function contract(root) {
  const { identity } = json(join(root, "docs/verification/m3-campaign-freeze.json"));
  const hero = json(join(root, "qa/pip-import.json")).runtime;
  assert.equal(identity.campaign, "m3-16");
  assert.equal(identity.stage, "integrated");
  assert.equal(identity.treatment, "illustrated");
  assert.deepEqual(identity.courses, ["keep", "meadow", "clouds", "ember", "crown"]);
  assert.equal(identity.includedIds.length, 16);
  assert.equal(new Set(identity.includedIds).size, 16);
  assert.equal(hero.path, "public/assets/hero/pip.glb");
  return { identity, hero, saveVersion: 2 };
}

export function assertLoaded(data, expected) {
  assert.deepEqual(JSON.parse(data.campaign), expected.identity, "Unexpected STARSTEP campaign or content");
  assert.equal(data.skykeep, "illustrated");
  assert.equal(data.pipModel, "production");
  assert.equal(data.pipDigest, expected.hero.sha256);
  assert.equal(data.saveVersion, String(expected.saveVersion));
}

export async function assertGamePage(page, timeout = 90000) {
  const canvas = page.locator('canvas[data-campaign][data-skykeep="illustrated"][data-pip-model="production"][data-save-version]');
  await canvas.waitFor({ state: "attached", timeout });
  const assets = await canvas.evaluate(node => ({ ...node.dataset }));
  assertLoaded(assets, contract(projectRoot()));
  return assets;
}

// Same canonical ordering as the device recorder. Include the server and every lazy asset.
export function outputDigest(output, skipStamp = false) {
  const hash = createHash("sha256");
  const paths = readdirSync(output, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory())
    .map(entry => relative(output, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter(file => !skipStamp || file !== stamp).sort();
  assert.ok(paths.length > 0, "Empty STARSTEP output");
  for (const file of paths) hash.update(file + "\0").update(readFileSync(join(output, file)));
  return hash.digest("hex");
}

// A public stamp authenticates no deployment. It ties the actual browser
// response to this local build when checked together with loaded JS hashes.
// The local receipt also covers the stamp itself, avoiding a self-hash.
function buildStamp(output) {
  return { campaign: "m3-16", payloadDigest: outputDigest(output, true) };
}

export function verifyPreview(root) {
  try {
    const output = previewOutput(root);
    const proof = json(receipt(root));
    const marker = json(join(output, stamp));
    assert.deepEqual(marker, buildStamp(output));
    assert.deepEqual(proof, { ...contract(root), output: relative(root, output),
      payloadDigest: marker.payloadDigest, digest: outputDigest(output) });
    return proof;
  } catch (cause) {
    throw new Error("Stale, incomplete or unverified STARSTEP output. Run npm run build before preview.", { cause });
  }
}

// A file left over in static/assets is insufficient. Start at the served home route.
export async function verifyOutput(root) {
  const output = previewOutput(root);
  const expected = contract(root);
  const { identity, hero } = expected;
  const config = json(join(output, "config.json"));
  const server = join(output, "functions/__server.func");
  assert.equal(config.version, 3);
  assert.ok(!existsSync(join(output, "static/index.html")));
  assert.ok(config.routes?.some(r => r.src === "/(.*)" && r.dest === "/__server"));
  assert.equal(json(join(server, ".vc-config.json")).handler, "index.mjs");
  const { default: app } = await import(pathToFileURL(join(server, "index.mjs")).href);
  const response = await app.fetch(new Request("http://127.0.0.1/"));
  assert.equal(response.status, 200);
  const home = await response.text();
  const entry = home.match(/<script\b[^>]*\bsrc=["']\/assets\/(index-[\w-]+\.js)["']/)?.[1];
  assert.ok(entry, "Missing STARSTEP home entry");
  const chunks = new Map();
  function visit(file) {
    if (chunks.has(file)) return;
    const code = readFileSync(join(output, "static/assets", file), "utf8");
    assert.ok(code.trim(), "Empty chunk " + file);
    chunks.set(file, code);
    for (const [, child] of code.matchAll(/(?:\bimport\s*(?:\(\s*)?|\bfrom\s*)["'`]\.\/([\w.-]+\.js)["'`]/g)) visit(child);
  }
  visit(entry);
  for (const name of ["routes", "campaign-boot", "ring", "ember", "crown"]) {
    assert.ok([...chunks.keys()].some(file => file.startsWith(name + "-")), "Missing integrated import " + name);
  }
  const code = [...chunks.values()].join("\n");
  for (const value of ["starstep-save-v2", identity.campaign, identity.revision, identity.stage, identity.treatment,
    ...identity.courses, ...identity.includedIds, hero.sha256, "/assets/hero/pip.glb"]) {
    assert.ok(code.includes(value), "Missing integrated client identity " + value);
  }
  assert.doesNotMatch(code, /pip-craft(?:-[\w-]+)?\.glb/, "Obsolete actor in client graph");
  const bytes = readFileSync(join(output, "static/assets/hero/pip.glb"));
  assert.equal(bytes.byteLength, hero.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hero.sha256);
  const marker = buildStamp(output);
  writeFileSync(join(output, stamp), JSON.stringify(marker) + "\n");
  return { ...expected, output: relative(root, output), payloadDigest: marker.payloadDigest, digest: outputDigest(output) };
}

if (isMainModule(import.meta.url)) {
  const root = projectRoot();
  const proof = await verifyOutput(root);
  writeFileSync(receipt(root), JSON.stringify(proof, null, 2) + "\n");
  console.log("Verified integrated STARSTEP", proof.digest);
}
