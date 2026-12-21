// Readiness for an identified build. "production" is an explicit opt-in
// backed by the independent importer, never inferred from a canvas marker.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");
const study = Object.freeze({ model: "craft", url: "/pip-craft.glb" });

export function checkedProduction(report) {
  assert.equal(report.mode, "production_preflight");
  assert.ok(report.ok && report.stage7?.ok && report.manifest?.ok);
  assert.equal(report.productionCertified, false);
  assert.deepEqual(report.findings, []);
  const glb = report.glbInspection;
  assert.ok(glb.ok && glb.status === "measured");
  assert.equal(glb.standards.status, "passed");
  assert.equal(glb.path, "public/assets/hero/pip.glb");
  assert.match(glb.sha256, /^[a-f0-9]{64}$/);
  assert.equal(report.manifest.runtimeSha256, glb.sha256);
  return Object.freeze({ model: "production", sha256: glb.sha256, url: "/assets/hero/pip.glb" });
}

export function resolveHero(profile, checkout = root) {
  if (profile === "m2-study") return study;
  assert.ok(["m2-production", "m3-production"].includes(profile), "Unknown hero profile");
  const result = spawnSync(process.execPath, [
    join(root, "scripts/asset-contract-check.mjs"), "--root", checkout, "--production",
    "--manifest", join(checkout, "qa/pip-import.json"),
  ], { encoding: "utf8" });
  assert.ok(result.stdout, result.stderr || result.error?.message);
  const report = JSON.parse(result.stdout);
  assert.equal(result.status, 0, "Production Pip required. " + JSON.stringify(report.findings));
  return checkedProduction(report);
}

let selected;
export function expectedHero() {
  return selected ??= resolveHero(process.env.STARSTEP_HERO_PROFILE ?? "m2-study");
}

// Inject before navigation. Inspect the response consumed by the game,
// never a separate file fetched after the fact. This runs in QA pages only.
export function observePip(hero) {
  if (hero.model !== "production" || window.__pipProof) return;
  const request = window.fetch;
  window.__pipProof = { expected: hero, observed: null };
  window.fetch = async function (...args) {
    const url = new URL(args[0]?.url ?? args[0], location.href);
    if (url.origin !== location.origin || url.pathname !== hero.url || url.searchParams.has("url"))
      return request.apply(this, args);
    // A rejected request leaves no prior proof. Late responses retain their
    // own object and cannot qualify a subsequent load.
    const proof = window.__pipProof = { expected: hero, observed: null };
    const response = await request.apply(this, args);
    if (response.ok && !response.redirected && response.url === url.href) {
      const digest = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
      proof.observed = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
    }
    return response;
  };
}

const instrumented = new WeakSet();
export async function prepareHero(page) {
  const hero = expectedHero();
  if (hero.model === "production" && !instrumented.has(page)) {
    await page.addInitScript(observePip, hero);
    instrumented.add(page);
  }
}

export async function waitForHero(page, skykeep) {
  const hero = expectedHero();
  const keep = skykeep ? '[data-skykeep="' + skykeep + '"]' : "";
  await page.waitForSelector('canvas[data-pip-model="' + hero.model + '"]' + keep);
  if (hero.model === "production") {
    const observed = await page.evaluate(() => window.__pipProof?.observed);
    assert.equal(observed, hero.sha256, "Wrong or unobserved Pip payload");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  console.log(JSON.stringify(resolveHero("m2-production")));
}
