/** Proposed study evidence. Derive all values from the running campaign
 * and its legal input recordings, including all five courses. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { FOLLOW } from "@/game/camera-control";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { CLIMB_TUNE } from "@/game/climb";
import { CROWN_GATE, PRACTICE } from "@/game/content/keep-m3";
import { campaignSummary } from "@/game/campaign-identity";
import { CHECKPOINT_FEET_TOLERANCE, projectRestoreSeals } from "@/game/course-rules";
import { sha, type M3Recording } from "@/game/m3-replay";
import { sectionRoute, type Journey } from "@/game/m3-routes";
import { firstClear } from "@/game/first-clear";
export { firstClear };
import { levelFor, type CampaignContext } from "@/game/progression";
import { CONTACT_TUNE, HAZARD_TUNE, MOVEMENT_RULES, TUNE } from "@/game/sim";

const pip = "public/assets/hero/pip.glb";
function binding(path: string) {
  const file = new URL("../../" + path, import.meta.url);
  const data = path.endsWith(".ts") ? Buffer.from(readFileSync(file, "utf8").replaceAll("\r\n", "\n")) : readFileSync(file);
  return { path, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

export function routeIdentity(name: Journey, trace: M3Recording) {
  const { events, end } = trace;
  const ticks = events.filter(e => e.action.type === "tick");
  const awards = events.flatMap(e => e.award ? [{ id: e.award, tick: e.tick, generation: e.generation }] : []);
  return {
    name, version: trace.manifestVersion, tickHz: trace.tickHz, start: trace.start,
    controls: "smart", fingerprint: trace.fingerprint, ticks: ticks.length,
    inputs: sha(ticks.map(e => e.action)), events: events.length, recording: trace.digest,
    awards, transitions: events.flatMap(e => e.transition ? [{ fromTo: e.transition, ring: e.portal }] : []),
    recoveries: events.flatMap(e => e.recovery ? [e.recovery] : []),
    presentations: events.flatMap(e => e.display ? [{ display: e.display, saved: e.saved }] : []),
    reloads: events.filter(e => e.action.type === "reload").map(e => e.persistence!.durable!.stars.length),
    outcome: { result: trace.result, hash: end.hash, outstanding: end.outstanding, save: end.save,
      course: end.snapshot.course, mode: end.snapshot.mode },
  };
}

export function campaignFreeze(context: CampaignContext, routes: ReturnType<typeof routeIdentity>[],
  clear: Awaited<ReturnType<typeof firstClear>>) {
  if (context.stage !== "integrated" || context.treatment !== "illustrated") throw Error("Expected illustrated integrated M3");
  const { campaign, boundOrder } = context;
  const ids = campaign.objectives.map(o => o.id);
  const files = [...new Set(boundOrder.flatMap(id => context.assets[id] ?? []))];
  const mounted = sectionRoute("integrated");
  return {
    version: 1, status: "proposed", decision: "O09 pending", profile: "production-pip",
    identity: campaignSummary(context), definition: campaign, definitionSHA256: sha(campaign),
    courses: boundOrder.map(id => ({ level: levelFor(context, id), attempts: context.attempts[id] ?? [],
      assets: context.assets[id] ?? [] })),
    skykeep: {
      additions: { g4: CROWN_GATE, practice: PRACTICE },
      facade: campaign.facade,
      seals: projectRestoreSeals(ids, new Set(), new Set(), campaign.facade).seals,
    },
    rules: {
      movement: TUNE, movementRules: MOVEMENT_RULES, moves: context.moves, climb: CLIMB_TUNE,
      contacts: CONTACT_TUNE, hazards: HAZARD_TUNE, checkpointFeetTolerance: CHECKPOINT_FEET_TOLERANCE,
      camera: { lens: CAMERA_LENS, chase: CHASE_CAMERA, follow: FOLLOW },
      sources: ["sim", "input", "course-rules", "progression", "climb", "camera-control", "save-v2", "save-events"]
        .map(name => binding("src/game/" + name + ".ts")),
    },
    hero: { model: "production", ...binding(pip) },
    assets: files.map(binding),
    mounted: { start: mounted.startSave, prefixTicks: mounted.tickInputs.length, prefix: sha(mounted.tickInputs),
      finish: mounted.finish, route: binding("src/game/m3-routes.ts"), expected: mounted.expected, firstClear: clear },
    routes,
  };
}

export const encodeFreeze = (manifest: ReturnType<typeof campaignFreeze>) => JSON.stringify(manifest, null, 2) + "\n";

export function compareFreeze(manifest: ReturnType<typeof campaignFreeze>, proposal: string) {
  const expected = proposal.replaceAll("\r\n", "\n");
  const actual = encodeFreeze(manifest);
  if (expected === actual) return;
  const lines = expected.split("\n");
  const line = actual.split("\n").findIndex((value, index) => value !== lines[index]);
  throw Error("M3 campaign changed at line " + (line < 0 ? lines.length : line + 1) + ". Review the proposal separately.");
}
