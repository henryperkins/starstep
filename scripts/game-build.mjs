import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { gameEntry } from "./game-entry.mjs";

// Keep local QA builds out of the directory that a raw prebuilt upload picks up.
const localOutput = (root) => join(root, ".output");
export const releaseOutput = (root) => join(root, ".vercel", "output");

// Nitro resolves its last build relative to the link file itself. Follow that
// choice even if both outputs exist.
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
  gameEntry(env, { command: "build", mode });
  const hosted =
    env.VERCEL === "1" || !!env.VERCEL_ENV || env.VERCEL_TARGET_ENV === "production";
  if (hosted && (mode !== "production" || env.NODE_ENV === "development" || env.STARSTEP_QA_BUILD)) {
    throw new Error("Hosted STARSTEP requires npm run build in production mode.");
  }
  return hosted ? releaseOutput(root) : localOutput(root);
}
