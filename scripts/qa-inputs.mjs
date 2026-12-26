import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Hash actual working files, including untracked additions. Never key a result by HEAD.
export function inputDigest(root, paths, settings = {}) {
  const hash = createHash("sha256");
  hash.update(JSON.stringify([process.version, process.platform, process.arch, settings]));
  function visit(path) {
    const file = join(root, path);
    const info = lstatSync(file);
    if (info.isDirectory()) {
      for (const name of readdirSync(file).sort()) {
        if (name !== "node_modules") visit(path + "/" + name);
      }
      return;
    }
    if (!info.isFile()) throw Error("Unverifiable input " + path);
    const bytes = readFileSync(file);
    hash.update(path + "\0" + bytes.length + "\0").update(bytes);
  }
  for (const path of paths) if (existsSync(join(root, path))) visit(path);
  return hash.digest("hex");
}

export const dependencies = ["package.json", "package-lock.json", "node_modules/.package-lock.json"];
// Terrain modules and platform templates live outside src but ship in the game.
export const terrainSources = ["meadow-pass/materials", "field-study/paint", "moss-study/atlas",
  "moss-study/landscape", "moss-study/carvings"].map(name => "docs/preproduction/specimens/" + name + ".mjs");
const runtimeSources = ["src", "public", "scripts/game-entry.mjs", ...terrainSources];
export function simulationInputs(root, env) {
  return inputDigest(root, [
    ...dependencies, ...runtimeSources, "scripts/game-test-cache.mjs", "scripts/game-test-register-sync.mjs",
    "scripts/game-test-hook.mjs", "scripts/check-game-tests.mjs", "scripts/game-verify.mjs", "scripts/qa-inputs.mjs",
    "tsconfig.json", "docs/preproduction/blueprints-v0.3/data",
    "node_modules/three/build", "node_modules/three/examples/jsm/loaders/GLTFLoader.js",
    "node_modules/three/examples/jsm/libs/meshopt_decoder.module.js",
    "node_modules/three/examples/jsm/utils/BufferGeometryUtils.js", "node_modules/three/package.json", "node_modules/zustand", "node_modules/react", "node_modules/vite/dist",
  ], [env.NODE_OPTIONS, env.NODE_ENV, env.NODE_DISABLE_COMPILE_CACHE]);
}

const buildScripts = [
  "scripts/production-build.mjs", "scripts/build-proof.mjs", "scripts/qa-inputs.mjs", "scripts/install-page.html",
  "scripts/sign-out-plan.mjs",
  "scripts/game-build.mjs", "scripts/campaign-data.mjs", "scripts/with-app-env.mjs", "scripts/app-env-plugin.mjs",
  "scripts/migration-plan.mjs", "scripts/migrate.mjs", "scripts/game-test-register-sync.mjs",
  "scripts/game-test-hook.mjs", "scripts/game-test-cache.mjs",
];
export function buildInputs(root) {
  const config = readdirSync(root).filter(name => /^(?:\.env(?:\.|$)|.*\.config\.|tsconfig.*\.json$)/.test(name)).sort();
  return inputDigest(root, [
    ...dependencies, ...config, ...runtimeSources, "server", "migrations", ...buildScripts,
    ...(existsSync(join(root, "scripts")) ? readdirSync(join(root, "scripts")).filter(name => name.startsWith("grok-pwa-")).sort().map(name => "scripts/" + name) : []),
    ".grok/app-env.json", "vercel.json", "qa/pip-import.json", "assets/manifest.json",
  ]);
}

// Servers intentionally override some build flags. Compare these flags when choosing
// a build to reuse, and always check the source and payload when serving a preview.
export function buildEnvironment(env) {
  const keys = Object.keys(env).filter(k =>
    /^(VITE_|STARSTEP_QA_(BUILD|SHA)$|VERCEL|NITRO_|NODE_(ENV|OPTIONS)$|X_CREATOR|GROK_)/.test(k)).sort();
  return createHash("sha256").update(JSON.stringify(keys.map(k => [k, env[k]]))).digest("hex");
}

// Keep one last successful result per deterministic check, with its exact inputs.
// Corrupt, interrupted or incompatible entries are misses. Never cache browser
// sessions, release decisions, skipped cases or failures.
export function lastPass(root, name, fingerprint) {
  const dir = join(root, "node_modules/.cache/starstep");
  const path = join(dir, name + ".json");
  const key = fingerprint();
  const checksum = value => createHash("sha256").update(key).update(JSON.stringify(value)).digest("hex");
  let hit;
  try {
    const item = JSON.parse(readFileSync(path, "utf8"));
    if (item.key === key && item.checksum === checksum(item.value)) hit = item.value;
  } catch { /* No complete result for these inputs. */ }
  return { hit, save(value) {
    if (key !== fingerprint()) throw Error("Inputs changed during " + name + ". Rerun the check.");
    mkdirSync(dir, { recursive: true });
    const tmp = path + "." + process.pid + ".tmp";
    writeFileSync(tmp, JSON.stringify({ key, value, checksum: checksum(value) }));
    renameSync(tmp, path);
  } };
}
