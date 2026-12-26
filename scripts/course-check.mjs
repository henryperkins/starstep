#!/usr/bin/env node
// Offline geometry inspection. Never writes level definitions or user saves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { integratedContext as context } from "@/game/levels";
import { campaignSummary } from "@/game/campaign-identity";
import { validateIntegratedContext } from "@/game/content/integrated";
import { exploreCampaign, validateCampaign } from "@/game/progression";
import { validateCatalog } from "@/game/course-validation";
import { contract } from "./build-proof.mjs";
import { gameEntry } from "./game-entry.mjs";

// Resolve actual files relative to the checkout. The campaign's own asset
// digest identifies the binding list. These hashes independently identify bytes.
function integratedAssets(context) {
  const files = new Set([...context.boundOrder.flatMap(id => context.assets[id]),
    "public/assets/hero/pip.glb", "src/game/music/foley.mp3"]);
  return [...files].map(file => {
    const data = readFileSync(new URL("../" + file, import.meta.url));
    const header = data.toString("ascii", 0, 12);
    if (!data.length ||
        (file.endsWith(".glb") && (header.slice(0, 4) !== "glTF" || data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length)) ||
        (file.endsWith(".webp") && (!header.startsWith("RIFF") || !header.endsWith("WEBP") || data.readUInt32LE(4) + 8 !== data.length)) ||
        (file.endsWith(".mp3") && !(header.startsWith("ID3") || (data[0] === 255 && (data[1] & 224) === 224))) ||
        (file.endsWith(".ts") && !/export (?:async )?function build(?:Ring|Ember|Crown)Art\b/.test(data.toString()))) {
      throw new Error("Unrecognized campaign asset: " + file);
    }
    return { file, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
  });
}

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== "--campaign" || args[1] !== "m3")) {
  throw Error("Use npm run course:check for the complete campaign. Standalone review and blueprint profiles are retired.");
}
gameEntry(process.env, { command: "serve", mode: "development" });
const root = resolve(import.meta.dirname, "..");
const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true }).trim();
const revision = git("rev-parse", "HEAD");
const checkoutDirty = Boolean(git("status", "--porcelain"));
const { identity, hero, saveVersion } = contract(root);
const campaign = campaignSummary(context);
assert.deepEqual(campaign, identity);
assert.deepEqual(validateCampaign(context.campaign), []);
assert.deepEqual(validateIntegratedContext(context), []);
const catalog = validateCatalog(context);
const { minVictory, maxCollection } = exploreCampaign(context.campaign);
const assets = integratedAssets(context);
assert.deepEqual(assets.find(a => a.file === hero.path), { file: hero.path, bytes: hero.bytes, sha256: hero.sha256 });
const report = { revision, checkoutDirty, campaign, saveVersion, ...catalog, minVictory, maxCollection, assets,
  ok: catalog.ok && catalog.reachable.length === 5 && catalog.totalReds === 24 && catalog.returns.length === 4 &&
    catalog.totalCrests === 16 && minVictory === 13 && maxCollection === 16 };
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exitCode = 1;
