import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

// Advance this pin only when the next illustrated stage is ready for players.
export const currentM3 = Object.freeze({
  VITE_STARSTEP_REVIEW_STAGE: "ember",
  VITE_STARSTEP_REVIEW_ART: "illustrated",
});

export function m3Environment(env) {
  for (const [flag, value] of Object.entries(currentM3)) {
    if (env[flag] && env[flag] !== value) {
      throw new Error(
        `${flag} conflicts with the current M3 build (${value}). Unset it and retry.`,
      );
    }
  }
  return { ...env, ...currentM3 };
}

// Keep local QA builds out of the directory that a raw prebuilt upload picks up.
const localOutput = (root) => join(root, ".output");
export const releaseOutput = (root) => join(root, ".vercel", "output");

// Nitro resolves its last build relative to the link file itself. Follow that
// choice even if both outputs exist, including in pre-M3 candidate checkouts.
export function previewOutput(root) {
  const base = resolve(root);
  const link = join(base, "node_modules/.nitro/last-build.json");
  if (!existsSync(link)) return localOutput(base);
  const { outputDir } = JSON.parse(readFileSync(link, "utf8"));
  const dir = resolve(link, outputDir);
  if (dir !== localOutput(base) && dir !== releaseOutput(base)) {
    throw new Error("Unexpected preview output. Rebuild the candidate first.");
  }
  return dir;
}

export function gameOutput(root, env, mode) {
  const hosted =
    env.VERCEL === "1" || env.VERCEL_ENV === "production" || env.VERCEL_TARGET_ENV === "production";
  const release = env.STARSTEP_M3_BUILD === "1";
  const current = Object.entries(currentM3).every(([flag, value]) => env[flag] === value);
  const production = mode === "production" && env.NODE_ENV !== "development";
  if ((hosted || release) && !(release && current && production)) {
    throw new Error("Refusing an unverified game build for Vercel. Use npm run build:m3.");
  }
  return release ? releaseOutput(root) : localOutput(root);
}
