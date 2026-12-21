import { hash } from "node:crypto";
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { resolve } from "node:path";

// Node 22 strips types again in each worker, even with NODE_COMPILE_CACHE.
// Reuse its own stripped source, keyed by Node version and the exact input bytes.
const cache = resolve("node_modules/.cache/game-ts", process.version);
const key = (source) => resolve(cache, hash("sha256", source));
export const cacheTypes =
  process.versions.node.startsWith("22.") && !process.env.NODE_DISABLE_COMPILE_CACHE;

export function prepareGameModules() {
  if (!cacheTypes) return;
  mkdirSync(cache, { recursive: true });
  for (const file of globSync("src/game/**/*.ts")) {
    if (file.endsWith(".d.ts")) continue;
    const source = readFileSync(file, "utf8");
    const dest = key(source);
    if (existsSync(dest)) continue;
    let js;
    try {
      js = stripTypeScriptTypes(source);
    } catch {
      // Leave diagnostics to the normal loader if this module gets imported.
      continue;
    }
    const tmp = `${dest}.${process.pid}.tmp`;
    writeFileSync(tmp, js);
    renameSync(tmp, dest);
  }
}

export function load(url, context, nextLoad) {
  const result = nextLoad(url, context);
  if (result.format !== "module-typescript") return result;
  const file = key(result.source);
  // Files can change between discovery and import.
  if (!existsSync(file)) return result;
  return { format: "module", source: readFileSync(file, "utf8"), shortCircuit: true };
}
