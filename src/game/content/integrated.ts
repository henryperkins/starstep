import { m3Campaign } from "@/game/content/campaign";
import { withCastle } from "@/game/content/castle";
import { buildM3Keep } from "@/game/content/keep-m3";
import { buildRing } from "@/game/content/ring";
import { buildEmber } from "@/game/content/ember";
import { buildCrown } from "@/game/content/crown";
import type { AttemptRule } from "@/game/course-rules";
import { courtyard, meadow, type CourseId, type Level } from "@/game/geometry";
import { validateCampaign, type CampaignContext, type CampaignDef } from "@/game/progression";
import type { BuildCourseArt, CourseArtBinding } from "@/game/art/course-illustration";

export type AreaBinding = { level: Level; attempts: readonly AttemptRule[]; assets: readonly string[] };
/** Each session receives separate geometry and attempt rules. */
export type AreaBindings = Partial<Record<CourseId, { illustrated?: () => AreaBinding }>>;

// Repository paths of course-owned files each treatment loads. Pip and foley are shared.
const KEEP_MUSIC = "src/game/music/skykeep.mp3";
const MEADOW_MUSIC = "src/game/music/meadow.mp3";
const KEEP_OPENING = ["src/game/art/assets/basin.glb", "src/game/art/assets/greensward.webp", "src/game/art/assets/stonework.webp"];

const keepArea = (assets: readonly string[]) => (): AreaBinding =>
  ({ level: withCastle(buildM3Keep(courtyard, m3Campaign)), attempts: [], assets });
const meadowArea = (): AreaBinding => ({ level: structuredClone(meadow), attempts: [], assets: [MEADOW_MUSIC] });

export const courseArtKits = {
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

const illustratedArea = (build: () => Omit<AreaBinding, "assets">, kit: CourseArtBinding, ...files: string[]) => ({
  illustrated: (): AreaBinding => ({ ...build(), assets: [kit.asset, ...files] }),
});

/** Course factories keep mutable geometry and rule steps local to each session. */
export const m3AreaBindings: AreaBindings = {
  keep: { illustrated: keepArea([...KEEP_OPENING, KEEP_MUSIC]) },
  meadow: { illustrated: meadowArea },
  clouds: illustratedArea(buildRing, courseArtKits.clouds),
  ember: illustratedArea(buildEmber, courseArtKits.ember),
  crown: illustratedArea(buildCrown, courseArtKits.crown, "src/game/art/assets/crown-sunwing.glb"),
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

/** Normal play owns fresh levels, the original campaign revision and all four gates. */
export function buildIntegratedContext(bindings: AreaBindings = m3AreaBindings): CampaignContext {
  const context = bindCampaign(m3Campaign, bindings);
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

function bindCampaign(campaign: CampaignDef, bindings: AreaBindings): CampaignContext {
  const stage = "integrated", treatment = "illustrated";
  const bound = campaign.order;
  const levels: Partial<Record<CourseId, Level>> = {};
  const assets: Partial<Record<CourseId, readonly string[]>> = {};
  const attempts: Partial<Record<CourseId, readonly AttemptRule[]>> = {};
  for (const id of bound) {
    const area = bindings[id];
    if (!area) throw new Error("The integrated campaign needs a " + id + " binding");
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
    levels[id] = binding.level;
    const files = [...binding.assets];
    const required = id === "keep" ? [...KEEP_OPENING, KEEP_MUSIC]
        : id === "meadow" ? [MEADOW_MUSIC] : [courseArtKits[id].asset];
    if (id === "crown") required.push("src/game/art/assets/crown-sunwing.glb");
    if (required.some(file => !files.includes(file))) throw new Error(`Missing illustrated assets for ${id}`);
    if (id === "keep") files.push("src/game/art/assets/course-journal.webp");
    if (id === "keep" && campaign.finale) {
      files.push("src/game/art/assets/restored-sky.glb");
      files.push("src/game/art/assets/sunwing-medal.webp");
    }
    assets[id] = files;
    attempts[id] = [...binding.attempts];
  }
  return { campaign, stage, treatment, boundOrder: bound, levels, assets, attempts, moves: { ledgeGrab: true, climb: true } };
}

/** Findings that keep a context out of an integrated candidate; empty when it binds the whole campaign. */
export function validateIntegratedContext(context: CampaignContext, campaign: CampaignDef = m3Campaign): string[] {
  const findings: string[] = [];
  const order = campaign.order.join();
  if (context.stage !== "integrated") findings.push(`stage must be integrated, not ${context.stage}`);
  if (context.treatment !== "illustrated") findings.push("illustrated assets required");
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
