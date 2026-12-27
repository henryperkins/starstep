// Run from the repository root. This module is also used by the offline checks.
import { expectedHero } from "../stage7-assets/hero-profile.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { globSync, mkdirSync, readFileSync } from "node:fs";
import { artLimits } from "../art-contract.mjs";
import { dirname, join, resolve } from "node:path";

const base = resolve(import.meta.dirname, "../..");
const cases = ["west", "gates", "return", "roof", "practice"];
export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

export function casesFor(name) {
  if (name === "all") return cases.slice();
  assert(cases.includes(name), "Choose --case all or one of " + cases.join(", "));
  return [name];
}

export function claimOutput(path) {
  const dir = resolve(path);
  mkdirSync(dirname(dir), { recursive: true });
  mkdirSync(dir); // exclusive, even if two reviewers use the same run name
  return dir;
}

export function openingFiles(entry = join(base, "src/game/art/skykeep-opening.ts")) {
  const imports = readFileSync(entry, "utf8").matchAll(/\b(?:from\s+|import\s*\(\s*)["']([^"']+)\?(?:url|inline)["']/g);
  return Array.from(imports, ([, name]) => resolve(dirname(entry), name));
}

// Keep legacy opening imports in place. New Skykeep exports live below
// assets/skykeep, including files loaded lazily or through a generated URL.
export function skykeepFiles(art = join(base, "src/game/art")) {
  const files = new Set(openingFiles(join(art, "skykeep-opening.ts")));
  for (const path of globSync(["skykeep*.ts", "royal-*.ts", "courier-*.ts"], { cwd: art })) {
    if (path.endsWith(".test.ts") || path === "skykeep-opening.ts") continue;
    for (const file of openingFiles(join(art, path))) files.add(file);
  }
  for (const path of globSync("assets/skykeep/**/*", { cwd: art, withFileTypes: true })) {
    if (path.isFile()) files.add(join(path.parentPath, path.name));
  }
  return [...files];
}

/** @param {readonly string[]} files */
export function uniqueBytes(files) {
  const sizes = new Map();
  for (const path of files) {
    const bytes = readFileSync(path);
    sizes.set(digest(bytes), bytes.length);
  }
  return [...sizes.values()].reduce((a, b) => a + b, 0);
}

// Count the exported art once, including images inlined by Vite. Compressed
// startup is a separate measurement covering the entire application.
export function skykeepBudget(files = skykeepFiles()) {
  const limit = artLimits.skykeep;
  const used = uniqueBytes(files);
  assert(used <= limit, "Skykeep artwork uses " + used + " bytes, exceeding " + limit);
  return { used, limit, remaining: limit - used };
}

// Existing art tools may still use the former name.
export { skykeepBudget as openingBudget };

export const reviewOrigin = process.env.STARSTEP_QA_ORIGIN ?? "http://127.0.0.1:8080";
// Production exposes only read access. Walk with actual keyboard events and
// counter-steer on the new heading once Smart Follow turns around the spring.
export async function walkToMeadowGate(page) {
  const pos = () => page.evaluate(() => window.__controlsTest.getPos());
  await page.keyboard.down("a");
  await page.keyboard.down("w");
  await page.waitForFunction(() => window.__controlsTest.getPos().x < -7.23);
  await page.keyboard.up("a");
  await page.keyboard.down("d");
  const turn = await pos();
  await page.waitForFunction(() => window.__controlsTest.getPos().z < -7.59);
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await page.waitForFunction(() => window.__controlsTest.getSpeed() < 0.01);
  const gate = await pos();
  assert(Math.hypot(gate.x + 8, gate.z + 9.2) < 1.85, "Missed the Meadow gate");
  return { turn, gate };
}

export const browserOptions =
  process.env.STARSTEP_QA_GPU === "1"
    ? {
        channel: "chromium",
        args: [
          "--enable-gpu",
          ...(process.platform === "win32" ? ["--use-gl=angle", "--use-angle=d3d11"] : []),
        ],
      }
    : { args: ["--enable-unsafe-swiftshader"] };
export function verifyFrames(dir, stamp, labels, shots) {
  const required = labels.flatMap((label) =>
    ["", "-gray"].map((suffix) => stamp + "-" + label + suffix + ".png"),
  );
  const files = shots.flatMap(({ pair }) => Object.keys(pair));
  assert.deepEqual(
    files.slice().sort(),
    required.slice().sort(),
    "Missing or duplicate color/grayscale capture for " + stamp,
  );
  for (const { pair } of shots) {
    for (const [file, hash] of Object.entries(pair))
      assert.equal(digest(readFileSync(join(dir, file))), hash, file);
  }
  return { required, frames: files };
}

/**
 * @typedef {{sha:string, expected:string, observed:string, hero:string, heroSha256?:string|null, keep:string,
 * errors:string[], frames:string[], required:string[]}} CaptureRecord
 * @param {CaptureRecord} record
 */
export function verifyCapture(record, profile = expectedHero()) {
  assert.match(record.sha, /^[\da-f]{40}$/);
  assert.match(record.expected, /^[\da-f]{64}$/);
  assert.equal(record.observed, record.expected, "Candidate changed during review");
  assert.equal(record.hero, profile.model, "Pip unavailable");
  assert.equal(profile.model, "production");
  {
    assert.match(profile.sha256, /^[0-9a-f]{64}$/);
    assert.equal(record.heroSha256, profile.sha256, "Pip digest mismatch");
  }
  assert.equal(record.keep, "illustrated", "Courtyard unavailable");
  assert.deepEqual(record.errors, []);
  assert(record.required.length > 0, "No captures requested");
  assert.equal(new Set(record.frames).size, record.frames.length, "Duplicate frame");
  for (const file of record.required) assert(record.frames.includes(file), "Missing frame " + file);
}
