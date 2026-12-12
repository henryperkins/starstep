import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { signed, pipSha, freezeSha } from "../checks.mjs";
export const here = dirname(fileURLToPath(import.meta.url));
export const root = resolve(here, "../../..");
export const hash = (b) => createHash("sha256").update(b).digest("hex");
export const read = (p) => JSON.parse(readFileSync(p));
export const save = (p, data) => writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
export const previous = join(root, "docs/preproduction/stage7/skykeep");
export const first = read(join(previous, "capture-manifest.json"));
export const pip = readFileSync(join(root, first.reference));
export const origin = process.env.STARSTEP_ORIGIN;
export const game = resolve(process.env.STARSTEP_GAME || ".");
export const launch = async () =>
  (await import("playwright")).chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || "/usr/bin/chromium",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
export function guard() {
  const git = (...args) => execFileSync("git", args, { cwd: game, encoding: "utf8" }).trim();
  assert.equal(git("rev-parse", "HEAD"), signed);
  assert.equal(git("status", "--porcelain"), "");
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(
    hash(readFileSync(join(game, "docs/verification/m2-graybox-freeze.json"))),
    freezeSha,
  );
  assert.equal(hash(pip), pipSha);
  for (const [file, digest] of Object.entries(first.harness))
    assert.equal(hash(readFileSync(resolve(here, "..", file))), digest, file);
}
export function newDir(name) {
  const dir = resolve(name);
  mkdirSync(dir);
  return dir;
}
export const png = (p, url) => writeFileSync(p, Buffer.from(url.split(",")[1], "base64"));
