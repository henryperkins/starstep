// Run from the repository root. This module is also used by the offline checks.
import { expectedHero } from "../stage7-assets/hero-profile.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  const imports = readFileSync(entry, "utf8").matchAll(/\bfrom\s+["']([^"']+)\?url["']/g);
  return Array.from(imports, ([, name]) => resolve(dirname(entry), name));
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
const manifest = () =>
  JSON.parse(readFileSync(join(base, "scripts/stage7-assets/playable-art.json"), "utf8"));

// Match the dev server to the working tree before accepting rendered pixels.
// Use Vite's raw text imports and hash binary assets as-delivered.
export async function verifyServer(page) {
  const entries = manifest();
  assert.match(reviewOrigin, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
  const hashes = await page.evaluate(async (entries) => {
    const result = {};
    for (const [path, expected] of Object.entries(entries)) {
      const url = "/" + path;
      const bytes = /\.(glb|webp|mp3)$/.test(url)
        ? await (await fetch(url, { cache: "no-store" })).arrayBuffer()
        : new TextEncoder().encode(
            (await import(url + "?raw&proof=" + expected)).default.replaceAll("\r\n", "\n"),
          );
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      result[path] = Array.from(new Uint8Array(hash), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
    }
    return result;
  }, entries);
  assert.deepEqual(hashes, entries, "The dev server is serving another candidate");
  return digest(JSON.stringify(hashes));
}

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

// Check the whole candidate, including the hero and HUD. Never update pins here.
export function identity() {
  const entries = manifest();
  const observed = {};
  for (const [file, hash] of Object.entries(entries)) {
    const b = readFileSync(join(base, file));
    observed[file] = digest(b.includes(0) ? b : b.toString("utf8").replaceAll("\r\n", "\n"));
    assert.equal(observed[file], hash, file);
  }
  const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: base, encoding: "utf8" }).trim();
  return {
    sha,
    assets: entries,
    expected: digest(JSON.stringify(entries)),
    observed: digest(JSON.stringify(observed)),
  };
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
  if (profile.model === "production") {
    assert.match(profile.sha256, /^[0-9a-f]{64}$/);
    assert.equal(record.heroSha256, profile.sha256, "Pip digest mismatch");
  }
  assert.equal(record.keep, "illustrated", "Courtyard unavailable");
  assert.deepEqual(record.errors, []);
  assert(record.required.length > 0, "No captures requested");
  assert.equal(new Set(record.frames).size, record.frames.length, "Duplicate frame");
  for (const file of record.required) assert(record.frames.includes(file), "Missing frame " + file);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [flag, name, ...extra] = process.argv.slice(2);
  assert(
    flag === "--case" && !extra.length,
    "usage: node scripts/skykeep/review.mjs --case <name>",
  );
  const selected = casesFor(name);
  const build = identity();
  const dir = claimOutput(
    join(
      base,
      "artifacts/game-qa/skykeep/review",
      name + "-" + build.sha.slice(0, 8) + "-" + new Date().toISOString().replaceAll(":", "-"),
    ),
  );
  console.log("Skykeep review", dir);
  const { review } = await import("./review-scenes.mjs");
  await review({
    dir,
    selected,
    build,
    digest,
    identity,
    verifyCapture,
    verifyFrames,
    verifyServer,
    browserOptions,
    reviewOrigin,
  });
}
