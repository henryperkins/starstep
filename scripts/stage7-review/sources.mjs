// Bundle a read-only browser fixture against the exact archived game and art.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  checkedInput,
  clean,
  git,
  hash,
  freezeHash,
  pipHash,
  runtime,
  study,
  toolsBase,
} from "../stage7-arrival/checks.mjs";

export const here = dirname(fileURLToPath(import.meta.url));
export const json = (data) => JSON.stringify(data, null, 2) + "\n";
const file = (...args) => readFileSync(join(...args));
export const archive = {
  "Meadow/manifest.json": "542358f0461bd630e353f771fe31b4bb5bb82bb1a3fccf06e6cb71cbc0488b7f",
  "Arrival/manifest.json": "892b63bd7edf65a3d0ea011487d67c60b293ab4703a35b59c483fdde43c61c08",
  "Direction/Sources.json": "a934a83f390e57ddb7b272e065cc6cca79ce050611936121062dc7c6a3f004e2",
};

export function sources(game, art, evidence) {
  const [meadow, arrival, guide] = Object.entries(archive).map(([p, h]) =>
    JSON.parse(checkedInput(evidence, p, h)),
  );
  const src = join(art, "docs/preproduction/specimens");
  const freeze = JSON.parse(
    checkedInput(game, "docs/verification/m2-graybox-freeze.json", freezeHash),
  );
  const deps = createRequire(join(game, "package.json"));
  const lock = JSON.parse(file(game, "package-lock.json"));
  const versions = { node: process.version };
  for (const key of Object.keys(meadow.versions).filter((k) => k !== "node")) {
    const v = JSON.parse(file(game, "node_modules", key, "package.json")).version;
    assert.equal(v, lock.packages["node_modules/" + key].version, key);
    assert.equal(v, meadow.versions[key]);
    versions[key] = v;
  }
  const { sourceHashes, inputHashes, paintHashes, fontHashes } = meadow;
  const toolHashes = {};
  const provenance = {
    runtime,
    study,
    toolsBase,
    freezeHash,
    archive,
    guide: guide.counts,
    versions,
    sourceHashes,
    inputHashes,
    paintHashes,
    fontHashes,
    toolHashes,
  };
  function tool(name, expected) {
    const bytes = expected ? checkedInput(here, name, expected) : file(here, name);
    toolHashes[name] = hash(bytes);
    return bytes.toString();
  }
  function verify() {
    clean(game, runtime);
    clean(art, study);
    assert.equal(git(game, "rev-parse", "HEAD^{tree}"), git(art, "rev-parse", runtime + "^{tree}"));
    assert.equal(git(art, "ls-files").split("\n").length, guide.counts.tracked);
    assert.equal(Object.keys(guide.files).length, guide.counts.tracked);
    for (const [f, r] of Object.entries(guide.files)) checkedInput(art, f, r.sha256);
    for (const [base, index] of [
      [game, sourceHashes],
      [src, inputHashes],
      [here, toolHashes],
    ])
      for (const [f, h] of Object.entries(index)) checkedInput(base, f, h);
  }
  tool("sources.mjs");
  verify();
  const pip = checkedInput(src, "pip-craft/pip-craft.glb", pipHash);
  const orchard = checkedInput(
    src,
    "moss-study/Orchard.glb",
    inputHashes["moss-study/Orchard.glb"],
  );
  const parts = JSON.parse(file(src, "pip-craft/report.json")).parts;
  const fonts = Object.fromEntries(
    Object.entries(fontHashes).map(([name, h]) => [
      name,
      checkedInput(evidence, "Materials/Device/assets/" + name, h),
    ]),
  );
  const modules = {
    "look.mjs": tool("selection.mjs"),
    "original.mjs": tool("../stage7-arrival/look.mjs", arrival.toolHashes["look.mjs"]),
    "variants.mjs": tool("../stage7-meadow/variants.mjs", meadow.toolHashes["variants.mjs"]),
    "digest.mjs": tool("../stage7-materials/digest.mjs"),
    "inputs.mjs":
      "export const parts=" +
      JSON.stringify(parts) +
      ",coinHash=" +
      JSON.stringify(paintHashes.coin) +
      ";",
  };
  for (const f of Object.keys(inputHashes).filter((n) => n.endsWith(".mjs")))
    modules[f] = file(src, f).toString();
  async function bundle(entry, extra) {
    const load = (name) => import(pathToFileURL(deps.resolve(name)));
    const { build } = await load("vite");
    const { default: tailwindcss } = await load("@tailwindcss/vite");
    const virtual = join(game, "__meadow_review__");
    const normalize = (id) => id.replaceAll("\\", "/");
    const registry = new Map(
      Object.entries({ ...modules, ...extra }).map(([n, s]) => [normalize(join(virtual, n)), s]),
    );
    const plugin = {
      name: "meadow-review",
      enforce: "pre",
      resolveId(id, from) {
        const path = normalize(from && id.startsWith(".") ? resolve(dirname(from), id) : id);
        if (registry.has(path)) return path;
      },
      load(id) {
        return registry.get(normalize(id));
      },
    };
    const before = process.cwd();
    try {
      process.chdir(game);
      const result = await build({
        root: game,
        configFile: false,
        publicDir: false,
        logLevel: "error",
        plugins: [plugin, tailwindcss()],
        define: { "process.env.NODE_ENV": JSON.stringify("production") },
        resolve: { alias: { "@": join(game, "src") } },
        build: {
          write: false,
          target: "es2022",
          lib: { entry: join(virtual, entry), formats: ["iife"], name: "MeadowReview" },
          rolldownOptions: { output: { codeSplitting: false } },
        },
      });
      const chunks = (Array.isArray(result) ? result[0] : result).output;
      assert.ok(chunks.length === 1 && chunks[0].code, "Unexpected fixture outputs");
      return chunks[0].code;
    } finally {
      process.chdir(before);
    }
  }
  return { deps, provenance, verify, tool, arrival, meadow, freeze, bundle, pip, orchard, fonts };
}
