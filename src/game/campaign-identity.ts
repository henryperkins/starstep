import type { CampaignContext } from "@/game/progression";
import { contentFingerprint, replayDigest } from "@/game/replay-recording";

export function campaignSummary(context: CampaignContext) {
  return {
    campaign: context.campaign.id, revision: context.campaign.revision,
    courses: context.boundOrder, content: contentFingerprint(context),
    stage: context.stage,
    treatment: context.treatment,
    includedIds: context.campaign.objectives.map(({ id }) => id),
    assetDigest: replayDigest(context.boundOrder.map((id) => [id, context.assets[id] ?? []])),
  };
}
