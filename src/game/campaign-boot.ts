import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext, courseArtKits, type AreaBindings } from "@/game/content/integrated";
import { campaignSummary } from "@/game/campaign-identity";
import { browserUpgradeHost, openCampaign, type CampaignBoot } from "@/game/m3-persistence";
import { browserCampaignStorage, type CampaignStorage, type M3Definition, type UpgradeHost } from "@/game/save-v2";

type Env = Readonly<Record<string, string | undefined>>;
type Summary = ReturnType<typeof campaignSummary>;
export type CampaignDeps = {
  storage: CampaignStorage;
  host: UpgradeHost;
  bindings?: AreaBindings;
  log?: (summary: Summary) => void;
  /** Aborted when the mount that asked has gone stale. */
  signal?: AbortSignal;
};

/** Validate every binding before opening storage or installing an upgrade watch. */
export async function bootIntegrated(env: Env, deps: CampaignDeps): Promise<CampaignBoot | null> {
  if (env.VITE_STARSTEP_REVIEW_STAGE || env.VITE_STARSTEP_REVIEW_ART || env.STARSTEP_GAME_ENTRY) {
    throw new Error("Integrated play must not set obsolete campaign or review flags.");
  }
  const context = buildIntegratedContext(deps.bindings);
  const { storage, host, log = logSummary, signal } = deps;
  const summary = campaignSummary(context);
  log(summary);
  if (signal?.aborted) return null;
  const campaign = await openCampaign(storage, m3Campaign as M3Definition, host);
  if (signal?.aborted) {
    campaign.dispose();
    return null;
  }
  return { context, campaign, summary, artKits: courseArtKits };
}

export function browserCampaignDeps(): CampaignDeps {
  return { storage: browserCampaignStorage(), host: browserUpgradeHost() };
}

function logSummary(summary: Summary) {
  console.info("[starstep] campaign", summary);
}
