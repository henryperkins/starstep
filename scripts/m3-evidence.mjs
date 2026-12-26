import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";
import { terrainSources } from "./qa-inputs.mjs";
import { git } from "./integrated-build.mjs";

export function sourceDigest(root) {
  const hash = createHash("sha256");
  // Include source art, runtime assets, test contracts and deployment settings.
  const files = new Set(git(root, "ls-files", "-co", "--exclude-standard", "-z", "--",
    "src", "scripts", "public", "server", "docs/preproduction/pip-v0.3/data", "assets/source/hero", "package*.json",
    "*.config.*", "tsconfig.json", ".grok/app-env.json").split("\0").filter(Boolean));
  for (const path of [...terrainSources, "qa/pip-import.json", "vercel.json", "assets/manifest.json"])
    if (existsSync(join(root, path))) files.add(path);
  for (const file of [...files].sort()) {
    if (/^scripts\/stage7-assets\/(pins|integrated-art)\.json$/.test(file)) continue;
    const bytes = readFileSync(join(root, file));
    hash.update(file + "\0" + bytes.length + "\0").update(bytes);
  }
  return hash.digest("hex");
}

export const json = file => JSON.parse(readFileSync(file, "utf8"));
export const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
export const sha = bytes => createHash("sha256").update(bytes).digest("hex");
export function evidenceDirectory(candidate, name) {
  const root = join(candidate.checkout, "artifacts", "game-qa");
  const label = process.env.STARSTEP_QA_RUN || new Date().toISOString().replaceAll(":", "-");
  assert.match(label, /^[a-zA-Z0-9_-]+(?:\.\d+Z)?$/);
  const base = join(root, candidate.sha + "-integrated-" + label);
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
  return { inputs };
}

export function versions() {
  const cli = process.env.AGENT_BROWSER || "agent-browser";
  const result = spawnSync(cli, ["--version"], { windowsHide: true, encoding: "utf8" });
  assert.equal(result.status, 0, "Missing agent-browser executable");
  assert.match(result.stdout, /\b0\.45\.\d+/);
  return { node: process.version, cli, version: result.stdout.trim() };
}

// Join successful resource entries from this preview to its build inventory.
// Packed media must equal the current source bytes. For bundled TypeScript, keep
// the generated chunk hash separately from the source hash in the working tree.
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
    // Strip exactly Vite's eight-character hash. Narration files such as
    // skykeep-1-<hash>.mp3 have a different stem from skykeep-<hash>.mp3.
    const matches = inventory.files.filter(f => {
      if (!requested.has(f.path)) return false;
      if (direct) return f.path === "/assets/hero/pip.glb";
      const built = parse(f.path);
      return built.dir === "/assets" && built.ext === (chunk ? ".js" : ext) &&
        /-[\w-]{8}$/.test(built.name) && built.name.slice(0, -9) === name;
    });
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
