import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, parse, resolve } from "node:path";
import { buildInventory } from "./device-harness/server.mjs";
import { sourceDigest } from "./m2-ui-pair.mjs";
import { git, m2Study, signed, studyRoot } from "./study-build.mjs";

export const json = file => JSON.parse(readFileSync(file, "utf8"));
export const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
export const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const freeze = "docs/verification/m2-graybox-freeze.json";

export function evidenceDirectory(candidate, name) {
  const root = join(candidate.checkout, "artifacts", "game-qa");
  const label = process.env.STARSTEP_D18_RUN || new Date().toISOString().replaceAll(":", "-");
  assert.match(label, /^[a-zA-Z0-9_-]+(?:\.\d+Z)?$/);
  const base = join(root, candidate.sha + "-d18-" + label);
  mkdirSync(base, { recursive: true });
  const out = join(base, name);
  mkdirSync(out);
  console.log("Evidence: " + out);
  return out;
}

export function identity(candidate) {
  const { checkout, sha: revision } = candidate;
  assert.ok(candidate.clean());
  assert.equal(git(checkout, "rev-parse", "HEAD"), revision);
  const tree = git(checkout, "rev-parse", "HEAD^{tree}");
  const inputs = { sha: revision, tree, sourceDigest: sourceDigest(checkout) };
  const current = readFileSync(join(checkout, freeze), "utf8").replaceAll("\r\n", "\n");
  assert.equal(current, git(checkout, "show", signed + ":" + freeze) + "\n");
  const signedFreeze = sha(current);
  const path = join(checkout, "docs/verification/m3-campaign-freeze.json");
  const proposal = existsSync(path) ? sha(readFileSync(path, "utf8").replaceAll("\r\n", "\n")) : null;
  return { inputs, signedFreeze, proposal };
}

export function versions() {
  const cli = process.env.AGENT_BROWSER || "agent-browser";
  const result = spawnSync(cli, ["--version"], { windowsHide: true, encoding: "utf8" });
  assert.equal(result.status, 0, "Missing agent-browser executable");
  assert.match(result.stdout, /\b0\.45\.\d+/);
  return { node: process.version, cli, version: result.stdout.trim() };
}

export function baselineReport(candidate, directory) {
  const { checkout, sha: revision } = candidate;
  assert.equal(revision, m2Study, "Expected the study M2 comparison revision");
  const root = join(checkout, "artifacts", "game-qa");
  const last = readdirSync(root).filter(name => name.startsWith(revision + "-") &&
    existsSync(join(root, name, "summary.json"))).sort().at(-1);
  const out = directory || (last && join(root, last));
  assert.ok(out, "Run verify:m2 in the isolated comparison checkout first");
  const summary = json(join(out, "summary.json"));
  assert.equal(resolve(summary.artifacts), resolve(out));
  assert.equal(summary.sha, revision);
  assert.equal(summary.heroProfile, "m2-study");
  assert.deepEqual(summary.source, identity(candidate).inputs);
  assert.equal(summary.checks.find(c => c.name === "build")?.status, "pass");
  const inventory = buildInventory(checkout);
  assert.equal(inventory.digest, summary.outputDigest, "Unexpected M2 output");
  return { out, inventory, summary };
}

export function requireIntegrated(candidate, receipt) {
  const previous = json(receipt);
  assert.deepEqual(previous.candidate, identity(candidate));
  const inventory = buildInventory(studyRoot(candidate, "integrated"));
  assert.equal(inventory.digest, previous.builds.integrated.digest);
  return inventory;
}

// Join successful resource entries from this preview to its build inventory.
// Packed media must equal the reviewed bytes. For bundled TypeScript, keep
// the generated chunk hash separately from the source hash in the proposal.
export function observedAssets(bindings, inventory, origin, resources,
  read = path => readFileSync(join(inventory.output, "static", path))) {
  const requested = new Set(resources.flatMap(([url, status]) => {
    const { origin: site, pathname } = new URL(url);
    return site === origin && status === 200 ? [pathname] : [];
  }));
  return bindings.map(source => {
    const { name, ext } = parse(source.path);
    const chunk = ext === ".ts";
    // Public art retains its contracted path. Require the exact request and
    // payload and reject sibling files, including the earlier study.
    const direct = source.path === "public/assets/hero/pip.glb";
    const matches = inventory.files.filter(f => requested.has(f.path) && (direct
      ? f.path === "/assets/hero/pip.glb"
      : f.path.startsWith("/assets/" + name + "-") && f.path.endsWith(chunk ? ".js" : ext)));
    assert.equal(matches.length, 1, "Expected exactly one loaded asset for " + source.path);
    const file = matches[0];
    const bytes = read(file.path);
    const sha256 = sha(bytes);
    assert.equal(bytes.length, file.bytes);
    if (!chunk) {
      assert.equal(sha256, source.sha256, source.path);
      assert.equal(bytes.length, source.bytes);
    }
    return { ...file, sha256, source: source.path, sourceSHA256: source.sha256 };
  });
}
