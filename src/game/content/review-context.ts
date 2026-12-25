import { m3Campaign } from "@/game/content/campaign";
import { withCastle } from "@/game/content/castle";
import { buildM3Keep } from "@/game/content/keep-m3";
import { buildRing } from "@/game/content/ring";
import { buildEmber } from "@/game/content/ember";
import { buildCrown } from "@/game/content/crown";
import type { AttemptRule } from "@/game/course-rules";
import { LEVELS, type CourseId, type Level } from "@/game/levels";
import { validateCampaign, type CampaignContext, type CampaignDef } from "@/game/progression";
import { contentFingerprint, replayDigest } from "@/game/replay-recording";
import type { BuildCourseArt, CourseArtBinding } from "@/game/art/course-illustration";

export type ReviewStage = "ring" | "ember" | "crown";
export type ReviewTreatment = "graybox" | "illustrated";
export type AreaBinding = { level: Level; attempts: readonly AttemptRule[]; assets: readonly string[] };
/** Per course and treatment. Each call returns a fresh level, so no two contexts share geometry. */
export type AreaBindings = Partial<Record<CourseId, Partial<Record<ReviewTreatment, () => AreaBinding>>>>;
type Env = Readonly<Record<string, string | undefined>>;

const STAGES: Readonly<Record<ReviewStage, readonly CourseId[]>> = {
  ring: ["keep", "meadow", "clouds"],
  ember: ["keep", "meadow", "clouds", "ember"],
  crown: ["keep", "meadow", "clouds", "ember", "crown"],
};
const TREATMENTS: readonly string[] = ["graybox", "illustrated"] satisfies readonly ReviewTreatment[];
const isStage = (value: string): value is ReviewStage => Object.hasOwn(STAGES, value);
const isTreatment = (value: string): value is ReviewTreatment => TREATMENTS.includes(value);

// Repository paths of course-owned files each treatment loads. Pip and foley are shared.
const KEEP_MUSIC = "src/game/music/skykeep.mp3";
const MEADOW_MUSIC = "src/game/music/meadow.mp3";
const KEEP_OPENING = ["src/game/art/assets/basin.glb", "src/game/art/assets/greensward.webp", "src/game/art/assets/stonework.webp"];

const keepArea = (assets: readonly string[]) => (): AreaBinding =>
  ({ level: buildM3Keep(LEVELS.keep, m3Campaign), attempts: [], assets });
const meadowArea = (): AreaBinding => ({ level: structuredClone(LEVELS.meadow), attempts: [], assets: [MEADOW_MUSIC] });

export const reviewArtKits = {
  clouds: {
    asset: "src/game/art/ring.ts", status: "ringArt",
    load: () => import("@/game/art/ring").then<BuildCourseArt>(({ buildRingArt }) => (level, ramp) => {
      const { sync, ...art } = buildRingArt(level, ramp);
      return { ...art, sync: (sim, time, wind) => sync(sim.solids, time, wind) };
    }),
  },
  ember: {
    asset: "src/game/art/ember.ts", status: "emberArt",
    load: () => import("@/game/art/ember").then(({ buildEmberArt }) => buildEmberArt),
  },
  crown: {
    asset: "src/game/art/crown.ts", status: "crownArt",
    load: () => import("@/game/art/crown").then(({ buildCrownArt }) => buildCrownArt),
  },
} satisfies Partial<Record<CourseId, CourseArtBinding>>;

const studyArea = (build: () => Omit<AreaBinding, "assets">, kit: CourseArtBinding, ...files: string[]) => ({
  graybox: (): AreaBinding => ({ ...build(), assets: [] }),
  illustrated: (): AreaBinding => ({ ...build(), assets: [kit.asset, ...files] }),
});

/** Course factories keep mutable geometry and rule steps local to each review. */
export const m3AreaBindings: AreaBindings = {
  keep: { graybox: keepArea([KEEP_MUSIC]), illustrated: keepArea([...KEEP_OPENING, KEEP_MUSIC]) },
  meadow: { graybox: meadowArea, illustrated: meadowArea },
  clouds: studyArea(buildRing, reviewArtKits.clouds),
  ember: studyArea(buildEmber, reviewArtKits.ember),
  crown: studyArea(buildCrown, reviewArtKits.crown, "src/game/art/assets/crown-sunwing.glb"),
};

function validateAttempts({ level, attempts }: AreaBinding, campaign: CampaignDef) {
  const mastery = campaign.objectives.filter((o) => o.course === level.id && o.kind === "mastery");
  // Timber Trail keeps the signed long-jump helper. New mastery crests require one ordered rule each.
  const required = mastery.filter((o) => !(o.id === "meadow-mastery" && level.longJump));
  if (attempts.length !== required.length) throw new Error(`${level.id} must bind one attempt per mastery crest`);
  for (const { id } of required) {
    const rule = attempts.find((r) => r.crestId === id);
    const star = level.stars.find((s) => s.id === id);
    const last = rule?.steps.at(-1);
    if (!rule || !star?.requiresMastery || last?.kind !== "land" || last.support !== star.requiredSupportIndex ||
      rule.steps[0].kind !== "launch" || rule.steps.some(({ support }) => !Number.isInteger(support) || !level.solids[support])) {
      throw new Error(`Invalid mastery attempt or landing support for ${id}`);
    }
  }
}

/** The M3 campaign limited to the bound areas: absent objectives never count and no finale exists without Crown. */
function reviewCampaign(stage: ReviewStage, bound: readonly CourseId[]): CampaignDef {
  const { finale, ...base } = m3Campaign;
  return {
    ...base,
    revision: `${m3Campaign.revision}+review-${stage}`,
    order: bound,
    objectives: m3Campaign.objectives.filter(({ course }) => bound.includes(course)),
    gates: m3Campaign.gates.filter(({ destination }) => bound.includes(destination)),
    ...(bound.includes("crown") ? { finale } : {}),
  };
}

/** Drop doors to unbuilt courses and the arches that frame them. */
function withoutUnbuilt(level: Level, bound: readonly CourseId[]): Level {
  const unbuilt = level.doors.filter(({ course }) => !bound.includes(course));
  const framesUnbuilt = (x: number, z: number) => unbuilt.some((door) => door.x === x && door.z === z);
  return {
    ...level,
    doors: level.doors.filter(({ course }) => bound.includes(course)),
    props: level.props.filter((prop) => {
      if (prop.k === "marker" && prop.kind === "crown") return bound.includes("crown");
      return prop.k !== "arch" || !framesUnbuilt(prop.x, prop.z);
    }),
  };
}

/**
 * A review build of one M3 stage: one real level, attempt list and explicit asset
 * list per included area, the M3 gates for included destinations with their full
 * IDs and costs, and nothing from unbuilt areas. Never falls back to another
 * treatment or to M2's gates.
 */
export function buildReviewContext(
  stage: ReviewStage, treatment: ReviewTreatment, bindings: AreaBindings = m3AreaBindings,
): CampaignContext {
  if (!isStage(stage)) throw new Error(`Unknown review stage: ${JSON.stringify(stage)}`);
  if (!isTreatment(treatment)) throw new Error(`Unknown review treatment: ${JSON.stringify(treatment)}`);
  return bindCampaign(stage, treatment, reviewCampaign(stage, STAGES[stage]), bindings);
}

/** Normal play owns fresh levels, the original campaign revision and all four gates. */
export function buildIntegratedContext(bindings: AreaBindings = m3AreaBindings): CampaignContext {
  const context = bindCampaign("integrated", "illustrated", m3Campaign, bindings);
  const findings = validateIntegratedContext(context);
  const doors = context.levels.keep!.doors;
  if (doors.length !== context.campaign.gates.length) findings.push("Expected four Skykeep gates");
  for (const { destination, count } of context.campaign.gates) {
    const level = context.levels[destination]!;
    const portal = level.returnPortal;
    const route = context.campaign.objectives.find(o => o.course === destination && (o.kind === "route" || o.kind === "finale"));
    if (!doors.some(d => d.course === destination && d.need === count && d.label === level.name)) {
      findings.push(`Missing or inconsistent ${destination} gate`);
    }
    if (!portal || !route || portal.destination !== "keep" || portal.requiredCrest !== route.id ||
        !level.solids[portal.supportIndex] || level.solids[portal.supportIndex].move) {
      findings.push(`Missing or inconsistent ${destination} return`);
    }
  }
  if (findings.length) throw new Error("Invalid integrated campaign: " + findings.join("; "));
  return context;
}

function bindCampaign(
  stage: ReviewStage | "integrated", treatment: ReviewTreatment, campaign: CampaignDef, bindings: AreaBindings,
): CampaignContext {
  const bound = campaign.order;
  const levels: Partial<Record<CourseId, Level>> = {};
  const assets: Partial<Record<CourseId, readonly string[]>> = {};
  const attempts: Partial<Record<CourseId, readonly AttemptRule[]>> = {};
  for (const id of bound) {
    const area = bindings[id];
    if (!area) throw new Error(`The ${stage} ${stage === "integrated" ? "campaign" : "review"} needs a ${id} binding`);
    const make = area[treatment];
    if (!make) throw new Error(`${id} has no ${treatment} binding`);
    const binding = make();
    if (binding.level.id !== id) throw new Error(`The ${id} binding returned level ${binding.level.id}`);
    const expected = campaign.objectives.filter(({ course }) => course === id).map(({ id: crest }) => crest).sort();
    const actual = binding.level.stars.map(({ id: crest }) => crest).sort();
    if (expected.join() !== actual.join()) {
      throw new Error(`${id} crests [${actual.join(", ")}] do not match the campaign's [${expected.join(", ")}]`);
    }
    validateAttempts(binding, campaign);
    // The castle belongs to normal play. Reviews keep the shared courtyard.
    levels[id] = stage !== "integrated" ? withoutUnbuilt(binding.level, bound)
      : id === "keep" ? withCastle(binding.level) : binding.level;
    const files = [...binding.assets];
    if (stage === "integrated") {
      const required = id === "keep" ? [...KEEP_OPENING, KEEP_MUSIC]
        : id === "meadow" ? [MEADOW_MUSIC] : [reviewArtKits[id].asset];
      if (id === "crown") required.push("src/game/art/assets/crown-sunwing.glb");
      if (required.some(file => !files.includes(file))) throw new Error(`Missing illustrated assets for ${id}`);
      if (id === "keep") files.push("src/game/art/assets/course-journal.webp");
    }
    if (id === "keep" && campaign.finale) {
      if (treatment === "illustrated") files.push("src/game/art/assets/restored-sky.glb");
      files.push("src/game/art/assets/sunwing-medal.webp");
    }
    assets[id] = files;
    attempts[id] = [...binding.attempts];
  }
  if (stage !== "integrated") {
    const findings = validateCampaign(campaign);
    if (findings.length) throw new Error(`Invalid ${stage} review campaign: ${findings.join("; ")}`);
  }
  return { campaign, stage, treatment, boundOrder: bound, levels, assets, attempts, moves: { ledgeGrab: true, climb: true } };
}

/** Findings that keep a context out of an integrated candidate; empty when it binds the whole campaign. */
export function validateIntegratedContext(context: CampaignContext, campaign: CampaignDef = m3Campaign): string[] {
  const findings: string[] = [];
  const order = campaign.order.join();
  if (context.stage !== "integrated") findings.push(`stage must be integrated, not ${context.stage}`);
  if (!context.moves?.ledgeGrab || !context.moves.climb) findings.push("moves must enable ledgeGrab and climb");
  if (context.campaign.id !== campaign.id || context.campaign.revision !== campaign.revision) {
    findings.push(`campaign ${context.campaign.revision} is not ${campaign.revision}`);
  }
  if (context.campaign.order.join() !== order || context.campaign.finale !== campaign.finale ||
    JSON.stringify(context.campaign.objectives) !== JSON.stringify(campaign.objectives) ||
    JSON.stringify(context.campaign.gates) !== JSON.stringify(campaign.gates)) {
    findings.push("integrated objectives, finale and gates must match the selected campaign");
  }
  if (context.boundOrder.join() !== order) findings.push(`boundOrder [${context.boundOrder.join(", ")}] must equal [${campaign.order.join(", ")}]`);
  if (Object.keys(context.levels).filter((id) => context.levels[id as CourseId]).join() !== order) findings.push("level keys must equal the campaign order");
  for (const id of campaign.order) {
    if (!Array.isArray(context.assets[id])) findings.push(`missing asset list for ${id}`);
    const level = context.levels[id];
    const expected = campaign.objectives.filter(o => o.course === id).map(o => o.id).sort();
    if (level?.id !== id || level.stars.map(s => s.id).sort().join() !== expected.join()) {
      findings.push(`integrated ${id} objectives do not match the campaign`);
    }
    if (!Array.isArray(context.attempts[id])) findings.push(`missing attempt list for ${id}`);
  }
  if (Object.keys(context.assets).filter((id) => context.assets[id as CourseId]).join() !== order) findings.push("asset keys must equal the campaign order");
  findings.push(...validateCampaign(context.campaign));
  return findings;
}

/** The review a build was asked for, or null for an ordinary build. Both inputs or neither. */
export function reviewSelection(env: Env): { stage: ReviewStage; treatment: ReviewTreatment } | null {
  const stage = env.VITE_STARSTEP_REVIEW_STAGE ?? "";
  const treatment = env.VITE_STARSTEP_REVIEW_ART ?? "";
  if (!stage && !treatment) return null;
  if (!stage || !treatment) throw new Error("A review build sets both VITE_STARSTEP_REVIEW_STAGE and VITE_STARSTEP_REVIEW_ART");
  if (!isStage(stage)) throw new Error(`Unknown review stage: ${JSON.stringify(stage)}`);
  if (!isTreatment(treatment)) throw new Error(`Unknown review treatment: ${JSON.stringify(treatment)}`);
  return { stage, treatment };
}

/** An integrated candidate is never a review build. */
export function assertNoReviewFlags(env: Env) {
  if (env.VITE_STARSTEP_REVIEW_STAGE || env.VITE_STARSTEP_REVIEW_ART) {
    throw new Error("An integrated candidate must not set VITE_STARSTEP_REVIEW_STAGE or VITE_STARSTEP_REVIEW_ART");
  }
}

/** What a review build logs: its stage, treatment, included crests and a digest of its bound assets. */
export function reviewSummary(context: CampaignContext, treatment: ReviewTreatment) {
  return {
    campaign: context.campaign.id, revision: context.campaign.revision,
    courses: context.boundOrder, content: contentFingerprint(false, context),
    stage: context.stage,
    treatment,
    includedIds: context.campaign.objectives.map(({ id }) => id),
    assetDigest: replayDigest(context.boundOrder.map((id) => [id, context.assets[id] ?? []])),
  };
}
