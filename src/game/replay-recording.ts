import type { Actions, Input, InputDevice, TickSource } from "@/game/input";
import { FOLLOW, type CameraMode } from "@/game/camera-control";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { CLIMB_TUNE } from "@/game/climb";
import { m2Context } from "@/game/content/m2-context";
import { normalizePrefs, PREFS_KEY, type PrefsV1 } from "@/game/prefs";
import { levelFor, type CampaignContext } from "@/game/progression";
import { SAVE_KEY, SaveRepository, type SaveV1, type StorageAccess } from "@/game/save";
import { Sim, TUNE } from "@/game/sim";
import { applyCrestCommand, type CrestReplayCommand, type Snapshot } from "@/game/diagnostics";

export const MAX_RECORD_EVENTS = 120_000;
export const MAX_RECORD_BYTES = 80_000_000;
/** Save V2 transactions have separate commit and delivery boundaries. They
 * are replayed by the M3 verifier, never parsed as a legacy V2 recording. */
export const M3_RECORDING_VERSION = 3 as const;
export type M3Boundary = { seq: number; tick: number; generation: number; after: string };
export type ReplayCommand = "start" | "pause" | "resume" | "restart" | "hub" | "toggleMute" | "retrySave"
  | "camera-smart" | "camera-free" | CrestReplayCommand;
export type RecordedInput = {
  first: boolean;
  actions: Actions;
  device: InputDevice;
  looking: boolean;
  look: { x: number; y: number };
  stickLook: { x: number; y: number };
};
export type RecordedEvent =
  | { kind: "tick"; input: RecordedInput; after: string }
  | { kind: "command"; command: ReplayCommand; after: string };
export type Recording = {
  manifestVersion: 2;
  tickHz: 60;
  content: string;
  sourceRevision: string | null;
  startSave: SaveV1 | null;
  startPrefs?: PrefsV1;
  /** Absent only on pre-follow V2 captures, which use the original steering rules. */
  cameraMode?: CameraMode;
  initial: string;
  events: RecordedEvent[];
  expected: Snapshot;
  saved: SaveV1 | null;
  invalidReason: string | null;
};

const commands = new Set<ReplayCommand>([
  "start", "pause", "resume", "restart", "hub", "toggleMute", "retrySave",
  "continue", "return", "confirm", "stay", "retry-save", "camera-smart", "camera-free",
]);
const boolKeys = [
  "jump", "crouch", "attack", "interact", "pause", "camLeft", "camRight", "camReset",
  "jumpPressed", "jumpReleased", "crouchPressed", "attackPressed", "interactPressed",
  "pausePressed", "camResetPressed",
] as const;

// A compact diagnostic checksum, not a signature or proof of origin.
// Round tiny floating-point variation; preserve discrete fields exactly.
export function replayDigest(value: unknown) {
  const json = JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v !== "number") return v;
    if (!Number.isFinite(v)) throw new Error("non-finite replay state");
    return Math.round(v * 1e8) / 1e8;
  });
  if (json === undefined) throw new Error("unserializable replay state");
  let hash = 2166136261;
  for (let n = 0; n < json.length; n++) hash = Math.imul(hash ^ json.charCodeAt(n), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function contentFingerprint(legacyCamera = false, context: CampaignContext = m2Context) {
  // Ignore presentation-only props/colors/names. Bind the context's gameplay levels, in bound order, and tuning.
  return replayDigest({
    tune: TUNE,
    // M2's signed hashes predate ordered attempts and campaign prerequisites.
    ...(context.campaign.id === "m2" ? {} : {
      campaign: context.campaign.id, gates: context.campaign.gates,
      attempts: context.boundOrder.map((id) => context.attempts[id] ?? []),
    }),
    ...(legacyCamera ? {} : { steering: "held-direction-v1", follow: FOLLOW, orbit: CHASE_CAMERA }),
    ...(context.moves ? {
      moves: context.moves,
      climbTune: CLIMB_TUNE,
      wallPractice: context.boundOrder.map((id) => levelFor(context, id).wallPracticeSupports ?? null),
    } : {}),
    levels: context.boundOrder.map((id) => levelFor(context, id)).map((level) => ({
      id: level.id, spawn: level.spawn, killY: level.killY, lava: level.lava,
      ...(level.lavaRecovery ? { lavaRecovery: level.lavaRecovery } : {}),
      solids: level.solids.map(({ min, max, move, climb }) => ({ min, max, move, ...(climb ? { climb } : {}) })),
      coins: level.coins,
      stars: level.stars.map(({ id, x, y, z, reds, requiresMastery, requiredSupportIndex }) =>
        ({ id, x, y, z, reds, requiresMastery, requiredSupportIndex })),
      enemies: level.enemies, doors: level.doors.map(({ course, x, y, z, need }) => ({ course, x, y, z, need })),
      checkpoints: level.checkpoints,
      returnPortal: level.returnPortal,
    })),
  });
}

export function captureTick(input: Input, first: boolean, uiCaptured = false): RecordedInput {
  const actions = input.sample();
  if (uiCaptured) {
    // Replay receives the input the simulation could act on, not modal activation.
    actions.jumpPressed = actions.jumpReleased = actions.interactPressed = actions.pausePressed = false;
    actions.jumpSeq = [];
  }
  return {
    first, actions, device: input.device, looking: input.looking,
    look: first ? input.peekLook() : { x: 0, y: 0 }, stickLook: { ...input.stickLook },
  };
}

export function tickSource(input: RecordedInput): TickSource {
  return {
    device: input.device, looking: input.looking, stickLook: { ...input.stickLook },
    sample: () => ({ ...input.actions, jumpSeq: [...input.actions.jumpSeq] }),
    consumeLook: () => ({ ...input.look }),
  };
}

export function applyRecordedCommand(sim: Sim, command: ReplayCommand) {
  if (command === "camera-smart" || command === "camera-free") {
    if (sim.pendingConfirm || (sim.mode !== "pause" && sim.mode !== "title")) return false;
    return sim.setCameraMode(command === "camera-smart" ? "smart" : "free");
  }
  if (command === "start" && sim.mode === "title") { sim.start(); return true; }
  if (command === "pause" && (sim.mode === "play" || sim.mode === "crest")) { sim.pause(); return true; }
  if (command === "resume" || command === "restart" || command === "hub") return sim.pauseAction(command);
  if (command === "toggleMute") { sim.toggleMute(); return true; }
  if (command === "retrySave") { sim.retrySave(); return true; }
  if (command === "start" || command === "pause") return false;
  return applyCrestCommand(sim, command);
}

const knownIds = (context: CampaignContext): readonly string[] => context.campaign.objectives.map(({ id }) => id);

function readSave(storage: StorageAccess, context: CampaignContext): SaveV1 | null {
  const result = new SaveRepository(knownIds(context), storage).load();
  if (result.warning) throw new Error(result.warning);
  return result.status === "empty" ? null : { ...result.save, stars: [...result.save.stars].sort() };
}

function stateHash(sim: Sim) { return replayDigest(sim.replayState()); }

export function createRecorder(sim: Sim, storage: StorageAccess, sourceRevision: string | null = null, limit = MAX_RECORD_EVENTS) {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_RECORD_EVENTS) throw new Error("invalid recording limit");
  let invalidReason: string | null = sim.mode === "title" && sim.time === 0 ? null : "recording must begin at initial title";
  let startSave: SaveV1 | null = null;
  // An M3 session persists through Save V2; this V1 format cannot replay it and must never read V1 for it.
  const v1Session = sim.context.campaign.id === "m2";
  if (!v1Session) invalidReason = "M3 sessions persist through Save V2; the V1 recording format cannot replay them";
  else try { startSave = readSave(storage, sim.context); } catch (err) { invalidReason = String(err); }
  const startPrefs = { ...sim.prefs };
  const cameraMode = sim.legacyCamera ? undefined : sim.cameraMode;
  const initial = stateHash(sim);
  const content = contentFingerprint(sim.legacyCamera, sim.context);
  const events: RecordedEvent[] = [];
  let sealed: Recording | null = null;
  const invalidate = (reason: string) => { if (!invalidReason && !sealed) invalidReason = reason; };
  function add(event: RecordedEvent) {
    if (sealed || invalidReason) return;
    if (events.length >= limit) { invalidate("recording event limit exceeded"); return; }
    events.push(event);
    if (sim.saveWarning) invalidate("storage failure during recording: " + sim.saveWarning);
  }
  return {
    invalidate,
    active: () => !sealed && !invalidReason,
    status: () => ({ events: events.length, invalidReason, sealed: sealed !== null }),
    tick(input: RecordedInput) {
      if (!sealed && !invalidReason) {
        try { add({ kind: "tick", input, after: stateHash(sim) }); } catch (err) { invalidate(String(err)); }
      }
    },
    command(command: ReplayCommand) {
      if (!sealed && !invalidReason) {
        try { add({ kind: "command", command, after: stateHash(sim) }); } catch (err) { invalidate(String(err)); }
      }
    },
    finish(): Recording {
      if (sealed) return structuredClone(sealed);
      let saved: SaveV1 | null = null;
      if (v1Session) try {
        saved = readSave(storage, sim.context);
        const expectedSave = { v: 1, stars: [...sim.found].sort(), muted: sim.snapshot().muted };
        const effective = saved ?? { v: 1, stars: [], muted: false };
        if (JSON.stringify(effective) !== JSON.stringify(expectedSave)) invalidate("saved progress differs from simulation (external write or failed persistence)");
      } catch (err) { invalidate(String(err)); }
      if (!events.some((event) => event.kind === "tick")) invalidate("recording contains no simulation ticks");
      try {
        if (events.at(-1)?.after !== stateHash(sim)) invalidate("unrecorded state change before export");
      } catch (err) { invalidate(String(err)); }
      sealed = {
        manifestVersion: 2, tickHz: 60, content, sourceRevision, startSave, startPrefs, initial,
        ...(cameraMode ? { cameraMode } : {}),
        events: [...events], expected: sim.snapshot(), saved, invalidReason,
      };
      return structuredClone(sealed);
    },
  };
}

function obj(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("expected object");
  return value as Record<string, unknown>;
}
function exact(value: Record<string, unknown>, keys: readonly string[]) {
  if (Object.keys(value).some((key) => !keys.includes(key)) || keys.some((key) => !(key in value))) throw new Error("unexpected or missing field");
}
function numberIn(value: unknown, limit: number) {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
}
function hashLike(value: unknown) { return typeof value === "string" && /^[a-f0-9]{8}$/.test(value); }
function saveValid(value: unknown, known: readonly string[]) {
  if (value === null) return;
  const save = obj(value);
  exact(save, ["v", "stars", "muted"]);
  if (save.v !== 1 || typeof save.muted !== "boolean" || !Array.isArray(save.stars)) throw new Error("invalid V1 save");
  if (save.stars.length > known.length || save.stars.some((id) => typeof id !== "string" || !known.includes(id)) || new Set(save.stars).size !== save.stars.length) throw new Error("invalid save crest IDs");
}
function vector(value: unknown, limit: number) {
  const v = obj(value);
  exact(v, ["x", "y"]);
  if (!numberIn(v.x, limit) || !numberIn(v.y, limit)) throw new Error("invalid input vector");
}

/** Validate before creating a simulation, and reject arbitrary extra/mutation fields. */
export function validateRecording(value: unknown, context: CampaignContext = m2Context): Recording {
  const r = obj(value);
  const fields = ["manifestVersion", "tickHz", "content", "sourceRevision", "startSave", "initial", "events", "expected", "saved", "invalidReason"];
  if ("cameraMode" in r) {
    fields.push("cameraMode");
    if (r.cameraMode !== "smart" && r.cameraMode !== "free") throw new Error("invalid camera mode");
  }
  if ("startPrefs" in r) {
    fields.push("startPrefs");
    const data = obj(r.startPrefs);
    exact(data, ["v", "volume", "sensitivity", "reducedMotion"]);
    const prefs = normalizePrefs(data);
    if (!prefs || prefs.volume !== data.volume || prefs.sensitivity !== data.sensitivity) throw new Error("invalid V1 preferences");
    if (prefs.reducedMotion && r.cameraMode === "smart") throw new Error("reduced motion requires Free Camera");
  }
  exact(r, fields);
  if (r.manifestVersion !== 2 || r.tickHz !== 60 || !hashLike(r.content) || !hashLike(r.initial)) throw new Error("unsupported recording format");
  if (r.invalidReason !== null) throw new Error("recording marked invalid: " + String(r.invalidReason));
  if (r.sourceRevision !== null && (typeof r.sourceRevision !== "string" || !/^[a-f0-9]{40}$/.test(r.sourceRevision))) throw new Error("invalid source revision");
  const known = knownIds(context);
  saveValid(r.startSave, known); saveValid(r.saved, known);
  if (!Array.isArray(r.events) || r.events.length < 1 || r.events.length > MAX_RECORD_EVENTS) throw new Error("recording event count outside limits");
  let ticks = 0;
  for (const [index, value] of r.events.entries()) {
    try {
      const event = obj(value);
      if (!hashLike(event.after)) throw new Error("invalid state checksum");
      if (event.kind === "command") {
        exact(event, ["kind", "command", "after"]);
        if (typeof event.command !== "string" || !commands.has(event.command as ReplayCommand)) throw new Error("invalid command");
      } else if (event.kind === "tick") {
        exact(event, ["kind", "input", "after"]);
        const input = obj(event.input);
        exact(input, ["first", "actions", "device", "looking", "look", "stickLook"]);
        if (typeof input.first !== "boolean" || typeof input.looking !== "boolean" || (typeof input.device !== "string" || !["key", "pad", "touch"].includes(input.device))) throw new Error("invalid input flags");
        vector(input.look, 1e6); vector(input.stickLook, 2);
        const a = obj(input.actions);
        exact(a, [...boolKeys, "moveX", "moveY", "jumpSeq"]);
        if (!numberIn(a.moveX, 1) || !numberIn(a.moveY, 1) || boolKeys.some((k) => typeof a[k] !== "boolean")) throw new Error("invalid logical actions");
        if (!Array.isArray(a.jumpSeq) || a.jumpSeq.length > 256 || a.jumpSeq.some((v) => typeof v !== "boolean") || a.jumpPressed !== a.jumpSeq.includes(true) || a.jumpReleased !== a.jumpSeq.includes(false)) throw new Error("invalid ordered jump transitions");
        ticks++;
      } else throw new Error("unknown event kind");
    } catch (err) { throw new Error("event " + (index + 1) + ": " + String(err)); }
  }
  if (!ticks) throw new Error("no simulation ticks");
  obj(r.expected);
  return r as unknown as Recording;
}

export type RecordingResult =
  | { ok: true; ticks: number; events: number; snapshot: Snapshot; saved: SaveV1 | null }
  | { ok: false; event: number; tick: number; reason: string; snapshot?: Snapshot };

export function checkRecording(
  value: unknown, observe?: (sim: Sim, tick: number, event: number) => void, context: CampaignContext = m2Context,
): RecordingResult {
  let eventIndex = 0, tick = 0;
  let sim: Sim | undefined;
  try {
    const r = validateRecording(value, context);
    if (r.content !== contentFingerprint(r.cameraMode === undefined, context)) throw new Error("gameplay content/tuning fingerprint changed");
    const memory = new Map<string, string>();
    if (r.startSave) memory.set(SAVE_KEY, JSON.stringify(r.startSave));
    if (r.startPrefs) memory.set(PREFS_KEY, JSON.stringify(r.startPrefs));
    const storage = () => ({ getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, raw: string) => { memory.set(key, raw); } });
    sim = new Sim(storage, r.cameraMode ?? "legacy", context);
    if (stateHash(sim) !== r.initial) throw new Error("initial state diverged");
    for (const event of r.events) {
      eventIndex++;
      if (event.kind === "command") {
        if (!applyRecordedCommand(sim, event.command)) throw new Error("command not allowed in " + sim.mode);
      } else {
        tick++;
        sim.step(1 / 60, event.input.first, tickSource(event.input));
      }
      const actual = stateHash(sim);
      observe?.(sim, tick, eventIndex);
      if (actual !== event.after) throw new Error("state checksum expected " + event.after + ", got " + actual);
    }
    const snapshot = sim.snapshot();
    if (replayDigest(snapshot) !== replayDigest(r.expected)) throw new Error("terminal snapshot differs");
    const saved = readSave(storage, context);
    if (JSON.stringify(saved) !== JSON.stringify(r.saved)) throw new Error("durable save differs");
    const reload = new Sim(storage, "smart", context).snapshot();
    if (reload.mode !== "title" || reload.course !== "keep" || JSON.stringify(reload.found) !== JSON.stringify(snapshot.found) || reload.muted !== snapshot.muted || reload.saveWarning) throw new Error("reload differs");
    return { ok: true, ticks: tick, events: eventIndex, snapshot, saved };
  } catch (err) {
    return { ok: false, event: eventIndex, tick, reason: String(err), ...(sim ? { snapshot: sim.snapshot() } : {}) };
  }
}
