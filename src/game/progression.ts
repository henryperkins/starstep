import type { FacadeLayout } from "@/game/catalog";
import type { Moves } from "@/game/climb";
import type { AttemptRule } from "@/game/course-rules";
import type { CourseId, Level } from "@/game/levels";

export type CrestId = string;
export type LegacyGate = "clouds" | "ember";
export type Destination = Exclude<CourseId, "keep">;
export type ObjectiveDef = {
  id: CrestId; name: string; course: CourseId;
  kind: "hub" | "route" | "exploration" | "reds" | "mastery" | "finale";
};
export type GateDef = { destination: Destination; count: number; requires: readonly CrestId[] };
export type CampaignDef = {
  id: "m2" | "m3-16"; revision: string; order: readonly CourseId[];
  objectives: readonly ObjectiveDef[]; gates: readonly GateDef[]; finale?: CrestId;
  facade: FacadeLayout;
};
export type CampaignContext = {
  campaign: CampaignDef;
  stage: "m2" | "ring" | "ember" | "crown" | "integrated";
  treatment?: "graybox" | "illustrated";
  boundOrder: readonly CourseId[];
  levels: Readonly<Partial<Record<CourseId, Level>>>;
  assets: Readonly<Partial<Record<CourseId, readonly string[]>>>;
  attempts: Readonly<Partial<Record<CourseId, readonly AttemptRule[]>>>;
  moves?: Moves;
};
export type GateState = {
  open: boolean; requiredCount: number; missingCount: number;
  missingIds: readonly CrestId[]; legacy: boolean;
};

/** No validated legacy grant: gates open only through normal eligibility. */
export const NO_LEGACY_ACCESS: ReadonlySet<LegacyGate> = new Set();

/** The tablet and all text surfaces describe the same decision. A required
 * route also counts towards the total. Never ask for an additional crest for it. */
export function gateCopy(campaign: CampaignDef, gate: GateState) {
  const routes = gate.missingIds.map((id) => campaign.objectives.find((o) => o.id === id)?.name ?? id);
  const total = `${gate.requiredCount} ${gate.requiredCount === 1 ? "crest" : "crests"}`;
  // If three routes are missing and the threshold is one away, a single
  // crest cannot open the door. Name the routes that cover the shortfall.
  const routesSuffice = routes.length > 0 && routes.length >= gate.missingCount;
  const more = `${gate.missingCount} more`;
  const caption = gate.open ? "Open" : !routesSuffice ? more : routes.length === 1 ? "1 route" : `${routes.length} routes`;
  const detail = gate.legacy ? "Previously unlocked" : gate.open ? (gate.requiredCount ? "Gate open" : "No crests needed")
    : gate.missingCount ? total + " needed" : "Count met";
  const need = gate.open ? null : !routes.length ? `${total} (${more})`
    : routesSuffice ? routes.join(", ") : `${more} crests including ${routes.join(", ")}`;
  return { open: gate.open, caption, detail, routes, need, showDetail: !gate.open || gate.legacy || !gate.requiredCount };
}

/** Prefer the next accessible route. If the count is short, suggest a
 * specific unearned crest in an open course. This also works after victory. */
export function nextCampaignGoal(campaign: CampaignDef, gates: ReadonlyMap<Destination, GateState>, found: ReadonlySet<string>) {
  const available = (o: ObjectiveDef) => !found.has(o.id) && (o.course === "keep" || gates.get(o.course)?.open);
  return campaign.objectives.find(o => (o.kind === "route" || o.kind === "finale") && available(o))
    ?? campaign.objectives.find(available);
}

export function gateRequirement(campaign: CampaignDef, gate: GateState) {
  if (campaign.id === "m2") return `${gate.requiredCount} ${gate.requiredCount === 1 ? "crest" : "crests"}`;
  return gateCopy(campaign, gate).need ?? "";
}

/** The context's level for a bound course. Unbound access throws; there is no fallback level. */
export function levelFor(context: CampaignContext, id: CourseId): Level {
  const level = context.boundOrder.includes(id) ? context.levels[id] : undefined;
  if (!level) throw new Error(`Course ${id} is not bound in the ${context.stage} context`);
  return level;
}

/**
 * Whether `destination` admits a player holding the session crests `found`
 * (durable and pending). Only distinct IDs the campaign knows count, and the
 * finale never counts toward its own Crown gate. A validated legacy grant opens
 * Ring or Ember only when normal eligibility fails. An open gate reports nothing
 * missing, so no prompt asks for more.
 */
export function gateState(
  campaign: CampaignDef, destination: Destination, found: ReadonlySet<string>, legacyAccess: ReadonlySet<LegacyGate>,
): GateState {
  const gate = campaign.gates.find((candidate) => candidate.destination === destination);
  if (!gate) throw new Error(`Campaign ${campaign.id} has no gate for ${destination}`);
  const known = new Set(campaign.objectives.map(({ id }) => id));
  let earned = 0;
  for (const id of found) {
    if (known.has(id) && !(destination === "crown" && id === campaign.finale)) earned++;
  }
  const unmet = gate.requires.filter((id) => !found.has(id));
  const eligible = earned >= gate.count && unmet.length === 0;
  const legacy = !eligible && (destination === "clouds" || destination === "ember") && legacyAccess.has(destination);
  const open = eligible || legacy;
  return {
    open,
    requiredCount: gate.count,
    missingCount: open ? 0 : Math.max(0, gate.count - earned),
    missingIds: open ? [] : unmet,
    legacy,
  };
}

/** The hub is always open. Any other course opens through its own gate, never a legacy grant. */
function enterable(campaign: CampaignDef, course: CourseId, held: ReadonlySet<string>) {
  if (course === "keep") return true;
  return campaign.gates.some((gate) => gate.destination === course) && gateState(campaign, course, held, NO_LEGACY_ACCESS).open;
}

/** What legal play can hold, from the definition alone. */
export type CampaignReach = {
  /** Fewest crests held once the finale is earned, or null if no order earns it. */
  minVictory: number | null;
  /** Most crests any legal order holds. */
  maxCollection: number;
  /** Crests earned by at least one legal order. */
  reachable: ReadonlySet<CrestId>;
};

/**
 * Enumerate every set of crests a player can hold, starting empty and earning only
 * awards whose course is open. `include` limits the awards a player takes, such
 * as skipping every red objective. Exhaustive over the 2^n award subsets, which
 * suits the 16-crest campaign.
 */
export function exploreCampaign(campaign: CampaignDef, include: (objective: ObjectiveDef) => boolean = () => true): CampaignReach {
  const awards = campaign.objectives.filter(include);
  const seen = new Uint8Array(2 ** awards.length);
  const queue = [0];
  seen[0] = 1;
  let minVictory: number | null = null;
  let maxCollection = 0;
  let union = 0;
  for (let head = 0; head < queue.length; head++) {
    const mask = queue[head];
    const held = new Set(awards.filter((_, bit) => mask & (1 << bit)).map(({ id }) => id));
    union |= mask;
    maxCollection = Math.max(maxCollection, held.size);
    if (campaign.finale !== undefined && held.has(campaign.finale)) minVictory = Math.min(minVictory ?? Infinity, held.size);
    const open = new Map<CourseId, boolean>();
    awards.forEach(({ course }, bit) => {
      const next = mask | (1 << bit);
      if (next === mask || seen[next]) return;
      let enter = open.get(course);
      if (enter === undefined) open.set(course, enter = enterable(campaign, course, held));
      if (!enter) return;
      seen[next] = 1;
      queue.push(next);
    });
  }
  return { minVictory, maxCollection, reachable: new Set(awards.filter((_, bit) => union & (1 << bit)).map(({ id }) => id)) };
}

const KINDS: readonly string[] = ["hub", "route", "exploration", "reds", "mastery", "finale"] satisfies
  readonly ObjectiveDef["kind"][];

/** Findings for a campaign definition; empty when it is valid. */
export function validateCampaign(campaign: CampaignDef): string[] {
  const findings: string[] = [];
  const courseOf = new Map<CrestId, CourseId>();
  for (const { id, kind, course } of campaign.objectives) {
    if (courseOf.has(id)) findings.push(`duplicate objective id: ${id}`);
    courseOf.set(id, course);
    if (!KINDS.includes(kind)) findings.push(`objective ${id} has an invalid kind: ${String(kind)}`);
  }
  const finales = campaign.objectives.filter(({ kind }) => kind === "finale").map(({ id }) => id);
  const finale = campaign.finale === undefined ? [] : [campaign.finale];
  if (finales.length !== finale.length || finales[0] !== finale[0]) {
    findings.push(`finale objectives [${finales.join(", ")}] do not match the campaign finale ${campaign.finale ?? "(none)"}`);
  }
  const gated = new Set<Destination>();
  for (const { destination, requires } of campaign.gates) {
    if (gated.has(destination)) findings.push(`duplicate gate for ${destination}`);
    gated.add(destination);
    for (const id of requires) if (!courseOf.has(id)) findings.push(`gate ${destination} requires unknown objective ${id}`);
  }
  // A prerequisite inside the gated course, or behind a gate that needs that course, can never come first.
  const behind = (course: CourseId, target: Destination, visited = new Set<CourseId>()): boolean => {
    if (course === target) return true;
    if (visited.has(course)) return false;
    visited.add(course);
    return campaign.gates.some(({ destination, requires }) => destination === course && requires.some((id) => {
      const next = courseOf.get(id);
      return next !== undefined && behind(next, target, visited);
    }));
  };
  for (const { destination, requires } of campaign.gates) {
    for (const id of requires) {
      const course = courseOf.get(id);
      if (course !== undefined && behind(course, destination)) {
        findings.push(`gate ${destination} requires ${id}, which is only reachable through ${destination}`);
      }
    }
  }
  const { reachable } = exploreCampaign(campaign);
  for (const { id } of campaign.objectives) if (!reachable.has(id)) findings.push(`objective ${id} is unreachable`);
  return findings;
}
