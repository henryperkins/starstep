// Resolve before any dev, build or preview entry can open storage.
/**
 * @param {Record<string, string | undefined>} env
 * @param {{command: string, isPreview?: boolean, mode: string}} options
 */
export function gameEntry(env, { command, isPreview = false, mode }) {
  const removed = ["STARSTEP_GAME_ENTRY", "STARSTEP_M3_BUILD", "VITE_STARSTEP_ENTRY",
    "VITE_STARSTEP_REVIEW_STAGE", "VITE_STARSTEP_REVIEW_ART", "STARSTEP_D18_STUDY", "STARSTEP_D18_MIXED",
    "STARSTEP_HERO_PROFILE", "STARSTEP_BUDGET_PROFILE", "STARSTEP_GAME", "STARSTEP_ART"].filter(key => env[key]);
  if (removed.length || mode.startsWith("starstep-")) {
    throw new Error("Remove " + (removed.join(", ") || "--mode " + mode) +
      ". STARSTEP always runs the complete illustrated campaign. Use npm run dev or npm run build.");
  }
  if (env.STARSTEP_QA_BUILD && (
    env.STARSTEP_QA_BUILD !== "integrated" || mode !== "production" || (command !== "build" && !isPreview) ||
    env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV || env.DATABASE_URL || env.VITE_AUTH_ENABLED !== "false" ||
    !/^[a-f0-9]{40}$/.test(env.STARSTEP_QA_SHA ?? "") || env.STARSTEP_QA_SHA !== env.VITE_STARSTEP_REVISION
  )) throw new Error("Invalid isolated STARSTEP QA build. Clear STARSTEP_QA_BUILD and use npm run build.");
  return "integrated";
}
