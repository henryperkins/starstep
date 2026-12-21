import { m3Campaign } from "@/game/content/campaign";
import {
  assertNoReviewFlags, buildIntegratedContext, buildReviewContext,
  reviewArtKits, reviewSelection, reviewSummary, type AreaBindings, type ReviewTreatment,
} from "@/game/content/review-context";
import type { CampaignContext } from "@/game/progression";
import { browserUpgradeHost, openCampaign, type CampaignBoot } from "@/game/m3-persistence";
import { browserCampaignStorage, type CampaignStorage, type M3Definition, type UpgradeHost } from "@/game/save-v2";

type Env = Parameters<typeof reviewSelection>[0];
type Summary = ReturnType<typeof reviewSummary>;
export type ReviewDeps = {
  storage: CampaignStorage;
  host: UpgradeHost;
  bindings?: AreaBindings;
  log?: (summary: Summary) => void;
  /** Aborted when the mount that asked has gone stale. */
  signal?: AbortSignal;
};

/**
 * A review build's entry. Build flags alone choose the stage and treatment, and
 * nothing reads storage until they name a bound stage. The campaign then opens on
 * Save V2 before anything constructs Game, Sim or World. Resolves null when the
 * mount went stale meanwhile, leaving nothing open.
 */
export async function bootReview(env: Env, deps: ReviewDeps): Promise<CampaignBoot | null> {
  const selected = reviewSelection(env);
  if (!selected) throw new Error("The review entry needs a review build: set VITE_STARSTEP_REVIEW_STAGE and VITE_STARSTEP_REVIEW_ART");
  const context = buildReviewContext(selected.stage, selected.treatment, deps.bindings);
  return openContext(context, selected.treatment, deps);
}

/** Validate every binding before opening storage or installing an upgrade watch. */
export async function bootIntegrated(env: Env, deps: ReviewDeps): Promise<CampaignBoot | null> {
  assertNoReviewFlags(env);
  return openContext(buildIntegratedContext(deps.bindings), "illustrated", deps);
}

async function openContext(
  context: CampaignContext, treatment: ReviewTreatment, { storage, host, log = logSummary, signal }: ReviewDeps,
): Promise<CampaignBoot | null> {
  const summary = reviewSummary(context, treatment);
  log(summary);
  if (signal?.aborted) return null;
  // Save V2 validates the campaign-wide record; a review context narrows only what gameplay counts.
  const campaign = await openCampaign(storage, m3Campaign as M3Definition, host);
  if (signal?.aborted) {
    campaign.dispose();
    return null;
  }
  return { context, campaign, summary, artKits: treatment === "illustrated" ? reviewArtKits : undefined };
}

export function browserReviewDeps(): ReviewDeps {
  return { storage: browserCampaignStorage(), host: browserUpgradeHost() };
}

function logSummary(summary: Summary) {
  console.info("[starstep] campaign", summary);
}
