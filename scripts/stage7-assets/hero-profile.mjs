// Production release and measurement reports require a full independent import.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");

function measuredActor(report) {
  assert.equal(report.mode, "production_preflight");
  assert.ok(report.manifest?.ok);
  assert.equal(report.productionCertified, false);
  const glb = report.glbInspection;
  assert.ok(glb.ok && glb.status === "measured");
  assert.equal(glb.standards.status, "passed");
  assert.equal(glb.path, "public/assets/hero/pip.glb");
  assert.match(glb.sha256, /^[a-f0-9]{64}$/);
  assert.equal(report.manifest.runtimeSha256, glb.sha256);
  return Object.freeze({ model: "production", sha256: glb.sha256, url: "/assets/hero/pip.glb" });
}

export function checkedProduction(report) {
  assert.ok(report.ok && report.stage7?.ok);
  assert.deepEqual(report.findings, []);
  return measuredActor(report);
}

function importReport(checkout) {
  const result = spawnSync(process.execPath, [
    join(root, "scripts/asset-contract-check.mjs"), "--root", checkout, "--production",
    "--manifest", join(checkout, "qa/pip-import.json"),
  ], { encoding: "utf8", windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  assert.ok(result.stdout, result.stderr || result.error?.message);
  return { status: result.status, report: JSON.parse(result.stdout) };
}

export function resolveHero(profile, checkout = root) {
  assert.equal(profile, "m3-production", "Unknown hero profile");
  const { status, report } = importReport(checkout);
  assert.equal(status, 0, "Production Pip required. " + JSON.stringify(report.findings));
  return checkedProduction(report);
}

// Keep independent runtime diagnostics when review is outstanding. A bad
// binary or manifest stops even diagnostics. Any gate error makes the
// invocation fail, including if a subsequent stage exits before requirePass().
export function measurementGate(checkout, record) {
  const { status, report } = importReport(checkout);
  record(report);
  const hero = measuredActor(report);
  const requirePass = () => {
    assert.equal(status, 0, "Production review failed. See production-preflight.json");
    return checkedProduction(report);
  };
  let approved = false;
  try {
    requirePass();
    approved = true;
  } catch (error) {
    process.exitCode = 1;
    console.error(error.message, "Continuing diagnostic measurements only.");
  }
  return { hero, approved, requirePass };
}

let selected;
export function expectedHero() {
  return selected ??= resolveHero(process.env.STARSTEP_HERO_PROFILE ?? "m3-production");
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
  console.log(JSON.stringify(resolveHero("m3-production")));
}
