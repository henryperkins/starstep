import { castlePieces, castleSupport, withCastle } from "@/game/content/castle";
import { CLIMB_TUNE, exposedHeight, FACES, type Face } from "@/game/climb";
import { courtyard, integratedContext, meadow, plat, type Level, type Mat, type Solid, type CourseId } from "@/game/levels";
import { gateState, levelFor, NO_LEGACY_ACCESS, type CampaignContext } from "@/game/progression";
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

/** Envelope of a full oscillation, including both stops. */
function sweep(solid: Solid) {
  const { min, max, move } = solid;
  if (!move) return solid;
  const axis = move.axis === "x" ? 0 : move.axis === "y" ? 1 : 2;
  const bounds: Pick<Solid, "min" | "max"> = { min: [...min], max: [...max] };
  bounds.min[axis] -= Math.abs(move.amp);
  bounds.max[axis] += Math.abs(move.amp);
  return bounds;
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

/** The capstone's safe stops, moving envelopes and finish must agree even
 * when either deck is at its far limit. Actual traversal is a separate check. */
export function validateCrown(level: Level) {
  const problems: Finding[] = [];
  const error = (location: string, message: string) =>
    problems.push({ severity: "error", location: "crown/" + location, message });
  const { solids, checkpoints, stars, returnPortal: portal } = level;
  if (level.id !== "crown" || checkpoints.length !== 3) error("stages", "expected three safe landings");
  if (level.enemies.length || level.lava) error("stages", "the tower is a movement challenge");
  const spawn = clearance(level.spawn, solids);
  if (spawn.intersects.length || spawn.supports.length !== 1 || solids[spawn.supports[0]].move)
    error("spawn", "the running start needs a clear static floor");
  const ids = new Set<string>();
  for (const [i, stop] of checkpoints.entries()) {
    const floor = solids[stop.supportIndex], fits = clearance(stop, solids);
    if (!floor || floor.move || fits.intersects.length || !fits.supports.includes(stop.supportIndex))
      error(stop.id, "checkpoint must sit on its own static landing");
    if (ids.has(stop.id) || stop.rank !== i + 1 || !stop.stage?.name || !stop.stage.tip || !(stop.r > 0))
      error(stop.id, "each stage needs a unique checkpoint, ordered rank and guidance");
    ids.add(stop.id);
  }
  const paths = solids.map(({ min, max, move }, i) => {
    if (!move) return { min, max };
    if (move.axis !== "x" || !(move.amp > 0 && move.period > 0)) error("solid/" + i, "invalid crossing shuttle");
    return { min: [min[0] - move.amp, min[1], min[2]], max: [max[0] + move.amp, max[1], max[2]] } as Pick<Solid, "min" | "max">;
  });
  for (const [i, box] of paths.entries()) {
    for (let j = 0; j < i; j++) {
      if (depth(box, paths[j]) > 1e-8) error("solid/" + i, "overlap with solid or shuttle path " + j);
    }
  }
  const marker = level.props.find(p => p.k === "marker" && p.kind === "wall-cue");
  const walls = marker?.k === "marker" && marker.walls?.map(i => solids[i]);
  const summit = checkpoints[2]?.supportIndex, top = solids[summit];
  if (!walls || !top || walls.some(w => !w || w.move || w.climb?.length || !close(w.max[1], top.max[1]) || !close(w.min[2], top.max[2])))
    error("shaft", "kick walls must meet the terrace at both rims without climb or movement");
  const crest = stars[0];
  if (!top || stars.length !== 1 || crest.id !== "crown-finale" || crest.requiredSupportIndex !== summit ||
    !clearance(crest, solids).supports.includes(summit) || Math.abs(crest.y - top.max[1] - TUNE.halfY) >= 1.12)
    error("crest", "one grounded finale must be within reach on the terrace");
  if (!top || !portal || portal.destination !== "keep" || portal.requiredCrest !== crest?.id ||
    portal.supportIndex !== summit || !close(portal.base[1], top.max[1]) ||
    !clearance({ x: portal.anchor[0], y: portal.anchor[1], z: portal.anchor[2] }, solids).supports.includes(summit) ||
    Math.abs(portal.anchor[1] - top.max[1] - TUNE.halfY) >= portal.verticalTol ||
    Math.hypot(portal.anchor[0] - crest.x, portal.anchor[2] - crest.z) < portal.radius + 1.12)
    error("portal", "the return ring needs separate, reachable footing beyond the crest");
  return problems;
}

/** Static checks over the levels a context binds, in its bound order. */
/** Check the four approaches and the precise additions allowed to the signed
 * courtyard. All original props, triggers, positions and solids must survive,
 * with the castle's pieces after them. */
function validateCourtyard(keep: Level, add: (location: string, message: string) => void) {
  const base = courtyard;
  const expected = structuredClone(base);
  expected.solids.push(plat(-20.2, 3.2, 19.6, 2.4, 2.4, 3.2, "stone"),
    { ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"] });
  expected.doors.forEach((d, i) => d.need = [0, 3, 6][i]);
  expected.doors.push({ course: "crown", x: 16.2, y: 1, z: -5.4, need: 12, label: "Crown of Skykeep" });
  expected.props.push({ k: "arch", x: 16.2, y: 0, z: -5.4, tint: "#564189", label: "Crown" },
    { k: "marker", kind: "crown", x: 16.2, y: .015, z: -4.2 });
  if (JSON.stringify(withCastle(expected)) !== JSON.stringify(keep)) add("keep", "outside the allowed practice, threshold, east tower and castle changes");
  const deck = castleSupport(86);
  for (let i = 17; i < keep.solids.length; i++) {
    const path = sweep(keep.solids[i]);
    for (let j = 0; j < (i === deck ? keep.solids.length : 17); j++) {
      if (i === j || depth(path, sweep(keep.solids[j])) <= 1e-8) continue;
      add("keep/solid/" + i, i === deck ? "ferry sweep intersects solid " + j : "overlap with courtyard solid " + j);
    }
  }
  const tower = keep.doors.find(d => d.course === "crown");
  if (!tower || !close(keep.solids[2].max[2], tower.z)) return add("keep/crown", "gate must be flush with K02");
  for (const door of keep.doors) {
    const p = { x: door.x, y: TUNE.halfY, z: door.z + 1.2 };
    const space = clearance(p, keep.solids);
    if (!space.supports.includes(0) || space.intersects.length) add("keep/" + door.course, "blocked gate approach");
    if (door !== tower && Math.hypot(tower.x - door.x, tower.z - door.z) <= 3.7) add("keep/crown", "overlapping gate triggers");
  }
  for (const { min, max } of keep.solids.slice(1)) {
    if (max[2] <= tower.z) continue;
    const gap = Math.hypot(Math.max(min[0] - tower.x, 0, tower.x - max[0]), Math.max(0, min[2] - tower.z));
    if (gap <= 1.85 + TUNE.halfX || (min[2] <= 8 && min[0] <= tower.x + TUNE.halfX && max[0] >= tower.x - TUNE.halfX))
      add("keep/crown", "blocked east tower approach or interaction semicircle");
  }
}

function validateBindings(context: CampaignContext, level: Level, add: (location: string, message: string) => void) {
  const { id, solids, returnPortal: ring } = level;
  if (id === "keep") validateCourtyard(level, add);
  if (id === "meadow" && JSON.stringify(level) !== JSON.stringify(meadow)) add(id, "Meadow geometry or objectives changed");
  const regular = id !== "keep" && id !== "crown";
  if (level.coins.filter(c => c.red).length !== (regular ? 8 : 0)) add(id, "expected eight reds in each regular course only");
  const hasFloor = (p: Point, index?: number) => {
    const space = clearance(p, solids);
    return !space.intersects.length && space.supports.some(i => (index === undefined || i === index) && !solids[i].move);
  };
  if (!hasFloor(level.spawn)) add(id + "/spawn", "no clear static starting floor");
  for (const [i, stop] of level.checkpoints.entries()) {
    if (stop.rank !== i + 1 || !Number.isInteger(stop.supportIndex) || !hasFloor(stop, stop.supportIndex))
      add(id + "/" + stop.id, "wrong rank or unsafe checkpoint support");
  }
  for (const crest of level.stars) {
    const objective = context.campaign.objectives.find(o => o.course === id && o.id === crest.id);
    if (objective?.name !== crest.name || (objective.kind === "reds") !== (crest.reds === 8) ||
        (objective.kind === "mastery") !== !!crest.requiresMastery) add(crest.id, "crest and campaign objective disagree");
    if (!hasFloor(crest, crest.requiredSupportIndex)) add(crest.id, "missing clear crest support");
  }
  if (id === "keep") {
    if (ring) add(id, "unexpected return portal in the courtyard");
    return;
  }
  if (level.doors.length) add(id, "only the courtyard has entry gates");
  const route = context.campaign.objectives.find(o => o.course === id && (o.kind === "route" || o.kind === "finale"));
  if (!ring || !route || ring.requiredCrest !== route.id || ring.destination !== "keep" || !triple(ring.base) || !triple(ring.anchor))
    return add(id + "/portal", "missing return to Skykeep or mismatched route crest");
  const [x, y, z] = ring.anchor, floor = solids[ring.supportIndex];
  if (!floor || floor.move || !same(ring.base, [x, floor.max[1], z]) || !hasFloor({ x, y, z }, ring.supportIndex) ||
      !finite(ring.radius) || ring.radius <= 0 || !finite(ring.verticalTol) || ring.verticalTol <= 0 ||
      Math.abs(y - floor.max[1] - TUNE.halfY) >= ring.verticalTol)
    add(id + "/portal", "unsafe return ring support or interaction height");
}

export function validateCatalog(context: CampaignContext = integratedContext) {
  const findings: Finding[] = [];
  const add = (location: string, message: string, severity: Finding["severity"] = "error") => findings.push({ severity, location, message });
  const seen = new Set<string>();
  const ids = context.boundOrder;
  const catalog = (id: CourseId) => levelFor(context, id);
  const total = ids.reduce((n, id) => n + catalog(id).stars.length, 0);
  for (const id of ids) {
    const level = catalog(id);
    if (context.stage === "integrated") validateBindings(context, level, add);
    if (id === "crown") findings.push(...validateCrown(level));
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
    const held = context.stage === "integrated" ? new Set([...reachable].flatMap(id => catalog(id).stars.map(s => s.id))) : null;
    for (const id of [...reachable]) for (const gate of catalog(id).doors) {
      if (!ids.includes(gate.course) || reachable.has(gate.course)) continue;
      const open = held ? gateState(context.campaign, gate.course, held, NO_LEGACY_ACCESS).open : gate.need <= count;
      if (open) { reachable.add(gate.course); changed = true; }
    }
  }
  if (context.stage === "integrated") {
    for (const id of ids) if (!reachable.has(id)) add(id, "route prerequisites prevent entry");
    return { ok: !findings.some(f => f.severity === "error"), totalCrests: total, reachable: [...reachable], findings,
      totalReds: ids.reduce((n, id) => n + catalog(id).coins.filter(c => c.red).length, 0),
      returns: ids.filter(id => catalog(id).returnPortal),
      limitation: "Static geometry and route prerequisites only. Traversal, camera and moving phases require live evidence." };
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
export function validateBlueprint(course: "keep" | "meadow", value: unknown, context: CampaignContext = integratedContext) {
  const data = record(value);
  if (data.schema !== "starstep-preproduction-blueprint/v0.3" || data.status !== "proposal_not_runtime" || !Array.isArray(data.solids)) throw new Error("unsupported v0.3 blueprint");
  const level = levelFor(context, course);
  const pinned = course === "keep" ? 8 : 15;
  const castle = course === "keep" && level.castle ? castlePieces() : [];
  const authored = (index: number) => {
    const piece = castle[index - 17];
    return piece && JSON.stringify(piece) === JSON.stringify(level.solids[index]) ? piece : undefined;
  };
  // A drawing can restate the ferry's neutral footprint. Only the unchanged
  // authored slot supplies the motion, regardless of what the drawing says.
  if (level.solids.some((s, i) => s.move && !authored(i)?.move))
    throw new Error("static blueprint cannot replace moving-platform metadata");
  if (data.solids.length < level.solids.length || data.solids.length > 1000) throw new Error("invalid solid count");
  const ids = new Set<string>();
  const solids: Solid[] = [];
  const findings: string[] = [];
  for (const [index, item] of data.solids.entries()) {
    const s = record(item);
    if ("move" in s) throw new Error("static blueprint cannot replace moving-platform metadata");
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
      const path = sweep(prior ?? computed);
      for (const [i, previous] of solids.entries()) {
        if (depth(path, sweep(previous)) <= 1e-8) continue;
        // Preserve a castle joint only when both solids still match their authored slots.
        const a = authored(index), b = authored(i);
        if (a && b && depth(a, b) > 1e-8) continue;
        findings.push(s.id + " intersects candidate solid " + i);
      }
    }
    // Preserve verified collision metadata (including climbable faces) and exact coordinates.
    solids.push(prior ? structuredClone(prior) : computed);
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
  entries: readonly { course: OverlayCourse; value: unknown }[], context: CampaignContext = integratedContext,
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
