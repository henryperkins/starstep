// Resolve the entry before the browser can open a save. Review flags remain
// an explicit pair. A development choice cannot advance the publishing pin.
/**
 * @param {Record<string, string | undefined>} env
 * @param {{command: string, isPreview?: boolean, mode: string}} options
 */
export function gameEntry(env, { command, isPreview = false, mode }) {
  const local = env.STARSTEP_QA_BUILD;
  if (local) {
    const stage = env.VITE_STARSTEP_REVIEW_STAGE, art = env.VITE_STARSTEP_REVIEW_ART;
    const match = local === "integrated" ? !stage && !art
      : (local === "ring" || local === "ember") && stage === local && art === "illustrated";
    if (!match || mode !== "production" || (command !== "build" && !isPreview) ||
        env.STARSTEP_GAME_ENTRY || env.STARSTEP_M3_BUILD || env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV ||
        env.DATABASE_URL || env.VITE_AUTH_ENABLED !== "false" || !/^[a-f0-9]{40}$/.test(env.STARSTEP_QA_SHA ?? "") ||
        env.STARSTEP_QA_SHA !== env.VITE_STARSTEP_REVISION) {
      throw new Error("Invalid isolated STARSTEP QA build.");
    }
    return local === "integrated" ? "integrated" : "review";
  }
  const named = mode === "starstep-m2" ? "m2" : mode === "starstep-m3" ? "integrated" : "";
  const requested = env.STARSTEP_GAME_ENTRY || named;
  if (requested && requested !== "integrated" && requested !== "m2") {
    throw new Error("Unknown STARSTEP_GAME_ENTRY. Choose integrated or m2.");
  }
  if (named && named !== requested) throw new Error("Conflicting STARSTEP entry choices.");
  if (requested === "integrated" && (command !== "serve" || isPreview)) {
    throw new Error("The integrated campaign entry is limited to local development.");
  }
  const stage = env.VITE_STARSTEP_REVIEW_STAGE ?? "";
  const art = env.VITE_STARSTEP_REVIEW_ART ?? "";
  if (stage || art) {
    if (requested) throw new Error("A campaign entry cannot also select a review.");
    if (!["ring", "ember", "crown"].includes(stage) || !["graybox", "illustrated"].includes(art)) {
      throw new Error("Choose a review stage and its art treatment together.");
    }
    return "review";
  }
  if (env.STARSTEP_M3_BUILD === "1") throw new Error("The named build requires its pinned review.");
  // Keep ordinary build output on the original M2 path. Local play, including
  // the workspace preview, starts the complete campaign without review flags.
  return requested || (command === "serve" && !isPreview ? "integrated" : "m2");
}
