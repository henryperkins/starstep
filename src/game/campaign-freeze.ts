/** Proposed study evidence. Derive all values from the running campaign
 * and its legal input recordings, independently of the signed M2 files. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { FOLLOW } from "@/game/camera-control";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { CLIMB_TUNE } from "@/game/climb";
import { CROWN_GATE, PRACTICE } from "@/game/content/keep-m3";
import { reviewSummary } from "@/game/content/review-context";
import { CHECKPOINT_FEET_TOLERANCE, projectRestoreSeals } from "@/game/course-rules";
import { recorder, sha, type M3Recording } from "@/game/m3-replay";
import { crownTraversal, sectionRoute, type Journey, type SectionTick } from "@/game/m3-routes";
import { replayDigest } from "@/game/replay-recording";
import { levelFor, type CampaignContext } from "@/game/progression";
import { CONTACT_TUNE, HAZARD_TUNE, MOVEMENT_RULES, TUNE } from "@/game/sim";

const pip = "docs/preproduction/specimens/pip-craft/pip-craft.glb";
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

/** Independent reference for the first timed tour in the mounted game.
 * The four main recordings use other prefixes, including the Meadow ring. */
export async function firstClear() {
  const prefix = sectionRoute("integrated").tickInputs;
  const run = await recorder();
  const finish: SectionTick[] = [];
  try {
    await run.play(prefix);
    for (const frame of crownTraversal(run.sim)) {
      finish.push(frame);
      await run.play([frame]);
      while (run.view()) {
        const command = run.view() === "victory" ? "credits" : "exit";
        await run.act({ type: "menu", command });
      }
    }
    const trace = run.finish();
    if (trace.result !== "resolved" || !trace.end.save?.completed || trace.end.save.stars.length !== 16 ||
        trace.end.snapshot.course !== "keep" || trace.end.snapshot.mode !== "play") throw Error("Incomplete first clear");
    const all = [...prefix, ...finish];
    return { ticks: all.length, finishTicks: finish.length, finishSHA256: sha(finish), inputsSHA256: sha(all),
      traceDigest: replayDigest(all), awards: trace.events.flatMap(e => e.award ? [{ id: e.award, tick: e.tick }] : []),
      displays: trace.events.flatMap(e => e.display ?? []), save: trace.end.save };
  } finally { run.dispose(); }
}

export function campaignFreeze(context: CampaignContext, routes: ReturnType<typeof routeIdentity>[],
  clear: Awaited<ReturnType<typeof firstClear>>) {
  if (context.stage !== "integrated" || context.treatment !== "illustrated") throw Error("Expected illustrated integrated M3");
  const { campaign, boundOrder } = context;
  const ids = campaign.objectives.map(o => o.id);
  const files = [...new Set(boundOrder.flatMap(id => context.assets[id] ?? []))];
  const mounted = sectionRoute("integrated");
  return {
    version: 1, status: "proposed", decision: "O09 pending", profile: "study-pip",
    identity: reviewSummary(context, context.treatment), definition: campaign, definitionSHA256: sha(campaign),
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
    hero: { model: "craft", permission: "O07 study only", ...binding(pip) },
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
