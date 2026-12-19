import { m2Context } from "@/game/content/m2-context";
import { CLIMB_TUNE, exposedHeight, FACES, type Face } from "@/game/climb";
import { plat, type Level, type Mat, type Solid, type CourseId } from "@/game/levels";
import { levelFor, type CampaignContext } from "@/game/progression";
import { CONTACT_TUNE, TUNE } from "@/game/sim";

type Point = { x: number; y: number; z: number };
type Finding = { severity: "error" | "warning"; location: string; message: string };
const mats = new Set<Mat>(["grass", "stone", "wood", "cloud", "brick", "crate", "sand", "roof"]);
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const triple = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every(finite);
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-8;
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => close(v, b[i]));
const point = (p: Point) => [p.x, p.y, p.z];
function depth(a: Pick<Solid, "min" | "max">, b: Pick<Solid, "min" | "max">) {
  return Math.min(...a.min.map((n, i) => Math.min(a.max[i], b.max[i]) - Math.max(n, b.min[i])));
}

// Sideways climbing stays on the gripped solid, even across a flush joint.
function sharesClimbSeam(a: Solid, b: Solid, face: Face) {
  if (!b.climb?.includes(face)) return false;
  const axis = face.endsWith("x") ? 0 : 2;
  const along = 2 - axis;
  const side = face.startsWith("+") ? "max" : "min";
  return close(a[side][axis], b[side][axis]) &&
    Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]) > 1e-8 &&
    (close(a.max[along], b.min[along]) || close(b.max[along], a.min[along]));
}

function clearance(p: Point, solids: Solid[]) {
  const player = {
    min: [p.x - TUNE.halfX, p.y - TUNE.halfY, p.z - TUNE.halfX] as Solid["min"],
    max: [p.x + TUNE.halfX, p.y + TUNE.halfY, p.z + TUNE.halfX] as Solid["max"],
  };
  const intersects = solids.flatMap((s, index) => depth(player, s) > 1e-8 ? [index] : []);
  // Spawn points are often above ground. Static support/clearance is not
  // dynamic falling, moving-platform, hazard, or patrol-phase proof.
  const supports = solids.flatMap((s, index) => {
    const gap = player.min[1] - s.max[1];
    return p.x >= s.min[0] + TUNE.halfX && p.x <= s.max[0] - TUNE.halfX &&
      p.z >= s.min[2] + TUNE.halfX && p.z <= s.max[2] - TUNE.halfX &&
      gap >= -1e-8 && gap <= 4 ? [index] : [];
  });
  return { intersects, supports };
}

/** Static checks over the levels a context binds, in its bound order. */
export function validateCatalog(context: CampaignContext = m2Context) {
  const findings: Finding[] = [];
  const add = (location: string, message: string, severity: Finding["severity"] = "error") => findings.push({ severity, location, message });
  const seen = new Set<string>();
  const ids = context.boundOrder;
  const catalog = (id: CourseId) => levelFor(context, id);
  const total = ids.reduce((n, id) => n + catalog(id).stars.length, 0);
  for (const id of ids) {
    const level = catalog(id);
    if (level.id !== id) add(id, "course key and id differ");
    if (!finite(level.killY)) add(id, "invalid kill plane");
    for (const [index, solid] of level.solids.entries()) {
      const where = id + "/solid/" + index;
      if (!triple(solid.min) || !triple(solid.max) || solid.min.some((v, axis) => v >= solid.max[axis])) add(where, "invalid AABB");
      if (!mats.has(solid.mat)) add(where, "unknown material");
      if (solid.move && (!["x", "y", "z"].includes(solid.move.axis) || !finite(solid.move.amp) || !finite(solid.move.period) || solid.move.period <= 0 || (solid.move.phase !== undefined && !finite(solid.move.phase)))) add(where, "invalid moving-platform definition");
      if (solid.climb?.length) {
        const body = { halfX: TUNE.halfX, halfY: TUNE.halfY, gap: CONTACT_TUNE.separation, lift: CONTACT_TUNE.ledgeSeparation };
        const named = new Set<Face>();
        if (solid.move) add(where, "climbable solid cannot move");
        if (level.wallPracticeSupports?.includes(index)) add(where, "climb face on a wall-kick practice wall");
        if (context.attempts[id]?.some((rule) => rule.steps.some((step) => step.kind === "kick" && step.support === index))) {
          add(where, "climb face on a wall kicked by an attempt rule");
        }
        if (level.longJump?.fromSupport === index || context.attempts[id]?.some((rule) =>
          rule.steps.some((step) => step.kind === "launch" && step.action === "long" && step.support === index))) {
          add(where, "climb face on a long-jump launch support");
        }
        for (const face of solid.climb) {
          if (!FACES.includes(face)) {
            add(where, "unknown climb face: " + face);
            continue;
          }
          if (named.has(face)) {
            add(where, "duplicate climb face: " + face);
            continue;
          }
          named.add(face);
          const adjacent = level.solids.findIndex((other, i) => i < index && sharesClimbSeam(solid, other, face));
          if (adjacent >= 0) add(where, `${face} climb faces meet at a seam with solid ${adjacent}. Use one solid for the wall.`);
          const axis = face.endsWith("x") ? 0 : 2;
          const thickness = solid.max[axis] - solid.min[axis];
          if (thickness < CLIMB_TUNE.minClimbDepth && !close(thickness, CLIMB_TUNE.minClimbDepth)) {
            add(where, "climb face " + face + " is thinner than " + CLIMB_TUNE.minClimbDepth);
          }
          const exposed = exposedHeight(index, level.solids, face, body);
          if (exposed < CLIMB_TUNE.minClimbHeight && !close(exposed, CLIMB_TUNE.minClimbHeight)) {
            add(where, "climb face " + face + " is exposed for less than " + CLIMB_TUNE.minClimbHeight);
          }
        }
      }
    }
    for (const [index, spawn] of [level.spawn, ...level.checkpoints].entries()) {
      const where = id + "/" + (index === 0 ? "spawn" : "checkpoint/" + (index - 1));
      if (!point(spawn).every(finite) || !finite(spawn.yaw)) { add(where, "non-finite spawn"); continue; }
      if (index > 0 && (!("r" in spawn) || !finite(spawn.r) || spawn.r <= 0)) add(where, "invalid activation radius");
      if (spawn.y - TUNE.halfY <= level.killY) add(where, "spawn at or below kill plane");
      const result = clearance(spawn, level.solids);
      if (result.intersects.length) add(where, "player body intersects solids: " + result.intersects.join(","));
      if (!result.supports.length) add(where, "no full-footprint static support within 4 world units below spawn");
      if (result.supports.some((s) => Boolean(level.solids[s].move))) add(where, "moving support requires phase-specific replay", "warning");
    }
    const coins = new Set<string>();
    for (const coin of level.coins) {
      if (!coin.id || coins.has(coin.id)) add(id, "missing/duplicate coin id: " + coin.id);
      coins.add(coin.id);
      if (!point(coin).every(finite)) add(id + "/" + coin.id, "non-finite coin position");
    }
    const redCount = level.coins.filter((c) => c.red).length;
    const redObjectives = level.stars.filter((s) => (s.reds ?? 0) > 0);
    if (redCount && (redObjectives.length !== 1 || redCount !== 8 || redObjectives[0]?.reds !== 8)) add(id, "red objective must match exactly eight red coins");
    if (!redCount && redObjectives.length) add(id, "red objective without red coins");
    for (const crest of level.stars) {
      if (!crest.id || seen.has(crest.id)) add(id, "missing/duplicate global crest id: " + crest.id);
      seen.add(crest.id);
      if (!point(crest).every(finite)) add(id + "/" + crest.id, "non-finite crest position");
    }
    for (const door of level.doors) {
      if (!ids.includes(door.course)) add(id, "unknown gate destination: " + door.course);
      if (!Number.isInteger(door.need) || door.need < 0 || door.need > total) add(id, "invalid gate threshold: " + door.need);
      if (!point(door).every(finite)) add(id, "non-finite gate position");
    }
  }
  const reachable = new Set<CourseId>();
  if (ids.includes("keep")) reachable.add("keep");
  let changed = true;
  while (changed) {
    changed = false;
    const count = [...reachable].reduce((n, id) => n + catalog(id).stars.length, 0);
    for (const id of [...reachable]) for (const gate of catalog(id).doors) {
      if (ids.includes(gate.course) && gate.need <= count && !reachable.has(gate.course)) { reachable.add(gate.course); changed = true; }
    }
  }
  for (const id of ids) if (!reachable.has(id)) add(id, "unreachable even under optimistic count-only gate model");
  return { ok: !findings.some((f) => f.severity === "error"), totalCrests: total, reachable: [...reachable], findings, limitation: "Static checks and optimistic count-only graph, not geometry traversal, moving phase, camera, hazard, or future route-prerequisite proof." };
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid blueprint object");
  return value as Record<string, unknown>;
}

/** The reviewed v0.3 blueprint schema is append-only and static. It intentionally
 * does not implement proposed crests, ranks, portal, props, or mastery triggers.
 */
export function validateBlueprint(course: "keep" | "meadow", value: unknown, context: CampaignContext = m2Context) {
  const data = record(value);
  if (data.schema !== "starstep-preproduction-blueprint/v0.3" || data.status !== "proposal_not_runtime" || !Array.isArray(data.solids)) throw new Error("unsupported v0.3 blueprint");
  const level = levelFor(context, course);
  const pinned = course === "keep" ? 8 : 15;
  if (level.solids.some((s) => s.move)) throw new Error("static blueprint cannot replace moving-platform metadata");
  if (data.solids.length < level.solids.length || data.solids.length > 1000) throw new Error("invalid solid count");
  const ids = new Set<string>();
  const solids: Solid[] = [];
  const findings: string[] = [];
  for (const [index, item] of data.solids.entries()) {
    const s = record(item);
    if (typeof s.id !== "string" || !s.id || ids.has(s.id)) throw new Error("duplicate or missing drawing solid id");
    ids.add(s.id);
    const { x, top, z, sx, sz, sy, mat } = s;
    if (!finite(x) || !finite(top) || !finite(z) || !finite(sx) || !finite(sz) || !finite(sy) || sx <= 0 || sz <= 0 || sy <= 0 || typeof mat !== "string" || !mats.has(mat as Mat)) throw new Error("invalid solid dimensions at " + index);
    const computed = plat(x, top, z, sx, sz, sy, mat as Mat);
    if (!triple(s.min) || !triple(s.max) || !same(s.min, computed.min) || !same(s.max, computed.max) || s.candidateSolidIndex !== index) throw new Error("bounds or order mismatch at " + s.id);
    const prior = level.solids[index];
    if (prior && (!same(computed.min, prior.min) || !same(computed.max, prior.max) || computed.mat !== prior.mat)) {
      throw new Error("existing collision solid changed or reordered: " + s.id);
    }
    if (index < pinned) {
      if (s.status !== "existing" || s.sourceSolidIndex !== index) throw new Error("invalid baseline solid: " + s.id);
    } else {
      if (s.status !== "proposed" || s.sourceSolidIndex !== null) throw new Error("non-append-only solid: " + s.id);
      for (const [i, previous] of solids.entries()) if (depth(computed, previous) > 1e-8) findings.push(s.id + " intersects candidate solid " + i);
    }
    solids.push(computed);
  }
  const staticChecks = validateCatalog({ ...context, levels: { ...context.levels, [course]: { ...level, solids } } });
  return {
    ok: !findings.length && staticChecks.ok, course, sourceCommit: typeof data.sourceCommit === "string" ? data.sourceCommit : null,
    existing: pinned, added: solids.length - pinned, findings, staticChecks, solids,
    limitation: "Only additive collision geometry is screened. Other blueprint fields are not implemented or certified.",
  };
}

export type OverlayCourse = "keep" | "meadow";

export function validateBlueprintOverlays(
  entries: readonly { course: OverlayCourse; value: unknown }[], context: CampaignContext = m2Context,
) {
  if (!entries.length) throw new Error("at least one overlay is required");
  const seen = new Set<OverlayCourse>();
  const overlays: {
    course: OverlayCourse;
    ok: boolean;
    sourceCommit: string | null;
    existing: number;
    added: number;
    findings: string[];
  }[] = [];
  const findings: string[] = [];
  const solidsByCourse: Partial<Record<OverlayCourse, Solid[]>> = {};
  const levels: Partial<Record<CourseId, Level>> = { ...context.levels };
  for (const entry of entries) {
    if (seen.has(entry.course)) throw new Error("duplicate overlay course: " + entry.course);
    seen.add(entry.course);
    const result = validateBlueprint(entry.course, entry.value, context);
    overlays.push({
      course: result.course,
      ok: result.ok,
      sourceCommit: result.sourceCommit,
      existing: result.existing,
      added: result.added,
      findings: result.findings,
    });
    for (const f of result.findings) findings.push(result.course + ": " + f);
    solidsByCourse[result.course] = result.solids;
    levels[result.course] = { ...levelFor(context, result.course), solids: result.solids };
  }
  const staticChecks = validateCatalog({ ...context, levels });
  return {
    ok: !findings.length && overlays.every((o) => o.ok) && staticChecks.ok,
    overlays,
    findings,
    staticChecks,
    solidsByCourse,
    limitation: "Only additive collision geometry is screened. Other blueprint fields are not implemented or certified.",
  };
}
