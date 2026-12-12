// Re-run existing camera work unchanged, under its own namespace.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { signed } from "./checks.mjs";
const game = resolve(process.env.STARSTEP_GAME);
const git = (...args) => execFileSync("git", args, { cwd: game, encoding: "utf8" }).trim();
assert.equal(git("rev-parse", "HEAD"), signed);
assert.equal(git("status", "--porcelain"), "");
const dir = resolve(process.argv[2]);
const origin = process.env.STARSTEP_ORIGIN;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const { m2CameraCheck, m2CameraHudCheck } = await import(
  pathToFileURL(join(game, "scripts/m2-camera-check.mjs"))
);
mkdirSync(dir);
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  await m2CameraCheck({ browser, origin, dir });
  await m2CameraHudCheck({ browser, origin, dir });
} finally {
  await browser.close();
}
assert.equal(git("status", "--porcelain"), "");
