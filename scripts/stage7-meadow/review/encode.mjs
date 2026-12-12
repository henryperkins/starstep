// Transcode viewing copies at their native resolution. Original capture bytes stay separate.
import { readdirSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { hash } from "../../stage7-arrival/checks.mjs";
const root = resolve(process.argv[2]),
  cache = resolve(process.argv[3]);
mkdirSync(cache, { recursive: true });
for (const file of readdirSync(join(root, "frames")).sort()) {
  if (!file.endsWith(".png")) continue;
  const path = join(root, "frames", file);
  const sha = hash(readFileSync(path)),
    out = join(cache, sha + ".webp");
  if (existsSync(out)) continue;
  execFileSync("magick", [path, "-quality", "84", "-define", "webp:method=2", out], {
    env: { ...process.env, MAGICK_THREAD_LIMIT: "1" },
  });
}
console.log("Viewing copies", readdirSync(cache).length);
