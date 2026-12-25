import { isMuted, resumeAudioFromBackground, setMuted, setVolume, sfx, unlock } from "@/game/audio";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { canMantle, climbFeet, climbs, CLIMB_TUNE, faceSpan, fits, grabPose, hangPose, isAttached, mantlePose, mantleSupport, normalOf, resolveClearPose, standPose, type Vec } from "@/game/climb";
import { FOLLOW, RunCamera, type CameraMode, type CameraRules } from "@/game/camera-control";
import { m2Context } from "@/game/content/m2-context";
import { surfaceContact, type Contact, type RuntimeSolid } from "@/game/contact";
import {
  advanceAttempt, beginLongJumpAttempt, cancelLongJumpAttempt, createLongJumpState, enemyBody, evaluateCheckpoint,
  hasRunProgress, landLongJumpAttempt, recordWallKick, resolveTickInteraction, spawnIsClear,
  type AttemptEvent, type AttemptRule, type AttemptState, type ConfirmKind, type LongJumpState, type PendingConfirm,
} from "@/game/course-rules";
import {
  STAR_MAX,
  type CheckpointDef,
  type CourseId,
  type Cue,
  type DoorDef,
  type Level,
  type StarDef,
} from "@/game/levels";
import type { Actions, TickSource, InputDevice } from "@/game/input";
import {
  CHECKPOINT_REACHED, courtyardGoal, lessonText, lookoutLesson, meadowBearing, routeTip, timberLesson, type LessonId,
} from "@/game/lessons";
import { altarHint, masteryRetry, nextMeadowObjective, onFlowerPath, redsHint, TIMBER_QUALIFIED } from "@/game/objectives";
import type { CampaignPersistence, SaveView } from "@/game/m3-persistence";
import { restorationChange, restoredCourt } from "@/game/restoration";
import {
  gateCopy, gateRequirement, gateState, levelFor, nextCampaignGoal, NO_LEGACY_ACCESS, type CampaignContext, type Destination, type GateState, type LegacyGate,
} from "@/game/progression";
import { useHud, type Announcement } from "@/game/store";

import { SaveRepository, type StorageAccess } from "@/game/save";
import { DEFAULT_SETTINGS_V2, saveFailure } from "@/game/save-v2";
import { effectiveReducedMotion, normalizePrefs, PrefsRepository, type PrefsPatch, type PrefsV1 } from "@/game/prefs";
export { SAVE_KEY } from "@/game/save";

export const TUNE = {
  run: 6.5,
  accel: 52,
  airAccel: 16,
  friction: 30,
  gRise: 24,
  gFall: 40,
  jumpV: 9.7,
  doubleV: 11.8,
  tripleV: 14,
  tripleBoost: 2.6,
  longV: 7.5,
  longSpeed: 12.2,
  backV: 13.2,
  backSpeed: 4.2,
  wallV: 11.4,
  wallSpeed: 7.4,
  poundV: -26,
  diveSpeed: 12.6,
  diveV: 3.1,
  coyote: 0.1,
  buffer: 0.12,
  chain: 0.28,
  step: 0.55,
  halfX: 0.32,
  halfY: 0.58,
};

// Replay recordings already fingerprint TUNE. Keep the additional graybox
// thresholds separate so extracting them preserves existing recordings.
export const MOVEMENT_RULES = {
  directionDeadzone: 0.05,
  runDeadzone: 0.08,
  steerDeadzone: 0.12,
  jumpReleaseVelocityScale: 0.55,
  jumpReleaseGravityScale: 1.7,
  longJumpMinSpeed: 4.2,
  longJumpDirectionMinSpeed: 0.4,
  diveMinSpeed: 4.6,
  diveBonkSpeed: 4.5,
  diveBonkStun: 0.22,
  wallRearmSeconds: 0.16,
  wallContactSeconds: 0.14,
  poundSpeedRetention: 0.15,
  poundEndlag: 0.14,
  poundTerminalSlack: 1,
  slideSeconds: 0.55,
  slideSpeed: 1.5,
  slideAcceleration: 8,
  slideFriction: 1.6,
  groundTurnRate: 14,
  airTurnRate: 7,
  lockedTurnRate: 10,
};

export const CONTACT_TUNE = {
  sweepFeetSlack: 0.08,
  sweepEndSlack: 0.02,
  resolveIterations: 4,
  floorResolveMaxRise: 1.2,
  floorResolveSlack: 0.05,
  separation: 0.001,
  wallMinRise: 0.045,
  ledgeMinRise: 0.04,
  ledgeGroundSlack: 0.08,
  ledgeAirMaxRise: 1.15,
  ledgeSeparation: 0.002,
  snapMaxRiseSpeed: 0.35,
  snapGroundReach: 0.22,
  snapAirReach: 0.28,
  snapLip: 0.1,
  snapFeetSlack: 0.04,
};

export const HAZARD_TUNE = {
  fallDamage: 2,
  lava: { feetHeight: 0.42, damage: 2, knockbackX: 2, knockbackY: 9 },
};

export type Action =
  | "idle"
  | "run"
  | "jump"
  | "double"
  | "triple"
  | "long"
  | "back"
  | "wall"
  | "pound"
  | "dive"
  | "slide"
  | "bonk"
  | "hurt"
  | "ledge"
  | "mantle"
  | "climb"
  | "lower";

const BODY = { halfX: TUNE.halfX, halfY: TUNE.halfY, gap: CONTACT_TUNE.separation, lift: CONTACT_TUNE.ledgeSeparation };
const CATCHES: ReadonlySet<Action> = new Set(["jump", "double", "triple", "long", "back"]);

export type Aabb = {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
};

export type LiveCoin = { id: string; x: number; y: number; z: number; red: boolean; got: boolean };
export type LiveStar = StarDef & { reds: number; got: boolean };
export type LiveEnemy = {
  id: string;
  x: number;
  y: number;
  z: number;
  ox: number;
  oz: number;
  yTop: number;
  range: number;
  speed: number;
  axis: "x" | "z";
  alive: boolean;
  deadT: number;
};

export type Fx = Contact | { kind: "coin" | "star" | "stomp"; x: number; y: number; z: number };

function wrap(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function dampAngle(cur: number, target: number, speed: number, dt: number) {
  const diff = wrap(target - cur);
  const max = speed * dt;
  return cur + Math.max(-max, Math.min(max, diff));
}

function approach(v: number, t: number, max: number) {
  const d = t - v;
  if (Math.abs(d) <= max) return t;
  return v + Math.sign(d) * max;
}

function overlap(b: Aabb, a: Aabb) {
  return b.minX < a.maxX && b.maxX > a.minX && b.minY < a.maxY && b.maxY > a.minY && b.minZ < a.maxZ && b.maxZ > a.minZ;
}

export class Sim {
  /** The campaign and levels this simulation plays, fixed for its lifetime. */
  readonly context: CampaignContext;
  mode: "title" | "play" | "pause" | "crest" = "title";
  time = 0;
  // Field initializers run before the constructor body, so these two cannot read
  // the context here. The constructor assigns them from its Keep.
  level: Level;
  solids: RuntimeSolid[] = [];
  colliders: Aabb[] = [];
  coins: LiveCoin[] = [];
  stars: LiveStar[] = [];
  enemies: LiveEnemy[] = [];
  found = new Set<string>();
  durableFound = new Set<string>();
  reds = 0;
  redNeed = 8;
  redAnnounced = false;
  checkpoint: CheckpointDef;
  private checkpointTrail: CheckpointDef[] = [];
  camYaw = 0;
  /** World-space basis latched at the beginning of a movement gesture. */
  moveYaw = 0;
  camPitch = CHASE_CAMERA.restPitch;
  camManual = 0;
  private readonly runCamera = new RunCamera();
  private selectedCamera: CameraMode;
  readonly legacyCamera: boolean;
  snapCam = true;
  shake = 0;
  bannerT = 0;
  tipT = 0;
  private tipText = "";
  private tipLesson: LessonId | null = null;
  private meadowHint: "ring" | "on-ring" | "objective" | null = null;
  private queuedCue: Cue | null = null;
  /** Presentation only: the first-checkpoint recovery lesson waits for the active lesson. */
  private recoveryPending = false;
  private shownCues = new Set<string>();
  crestName: string | null = null;
  crestId: string | null = null;
  crestFoundBefore = 0;
  announcement: Announcement | null = null;
  uiCaptured = false;
  private systemReducedMotion = false;
  near: DoorDef | null = null;
  fx: Fx[] = [];
  effectEpoch = 0;
  private muted = false;
  /** V1 repositories: the signed M2 path only. */
  private saves: SaveRepository | null = null;
  private preferences: PrefsRepository | null = null;
  /** Save V2: every M3 context persists through its session and never touches V1. */
  private v2: CampaignPersistence | null = null;
  private legacy: ReadonlySet<LegacyGate> = NO_LEGACY_ACCESS;
  private openedByCrest: string[] = [];
  private progressCache?: {
    key: number; legacy: ReadonlySet<LegacyGate>; gates: ReadonlyMap<Destination, GateState>;
    found: string[]; durableFound: string[];
  };
  readonly manifest: readonly string[];
  private submitted = new Set<string>();
  private submittedMuted = false;
  // This session's acknowledgements are consumed by the view director.
  // Loading a completed record restores the world without queueing a show.
  private revealPending = false;
  private collectionPending = false;
  prefs: PrefsV1;
  prefsWarning: string | null;
  pendingConfirm: PendingConfirm | null = null;
  private confirmToken = 0;
  practiceCue: string | null = null;
  private practiceCueT = 0;
  private longJump: LongJumpState | null = null;
  private wallPractice = { lastWall: -1, distinctCount: 0 };
  /** The course's bound attempt rules (M3) and each one's progress, keyed by its mastery crest. */
  private attemptRules: readonly AttemptRule[] = [];
  private attempts = new Map<string, AttemptState>();
  coyoteSupport = -1;
  checkpointRank = 0;
  get masteryQualified() {
    return (this.level.id === "meadow" && this.longJump?.status === "qualified") ||
      this.attemptRules.some(({ crestId }) => this.attempts.get(crestId)?.qualified);
  }
  /** Progress of the bound attempt rule for `crestId` in this course, or null where none is bound. */
  attemptState(crestId: string): AttemptState | null {
    const state = this.attempts.get(crestId);
    return state ? { ...state } : null;
  }
  /** A mastery crest's eligibility: its bound rule where one exists, else M2's long-jump helper. */
  qualifiedFor(crestId: string) {
    return this.attempts.get(crestId)?.qualified ??
      (crestId === "meadow-mastery" && this.level.id === "meadow" && this.longJump?.status === "qualified");
  }
  /**
   * Feed one actual simulation event to the course's bound rules. Only the
   * simulation calls this, so nothing the renderer sees can advance an attempt.
   */
  private attempt(event: AttemptEvent) {
    for (const rule of this.attemptRules) {
      const { state, justQualified } = advanceAttempt(rule, this.attempts.get(rule.crestId)!, event);
      this.attempts.set(rule.crestId, state);
      const name = justQualified && !this.found.has(rule.crestId) ? this.stars.find(({ id }) => id === rule.crestId)?.name : undefined;
      if (name) {
        const message = `${name} qualified. Walk to the crest.`;
        this.showPractice(message);
        this.announce(message);
      }
    }
  }
  get redsCrestPending() {
    return this.stars.some((crest) => crest.reds > 0 && !this.found.has(crest.id));
  }
  get lastMeadowRed() {
    if (this.level.id !== "meadow" || this.reds !== this.redNeed - 1 || !this.redsCrestPending) return null;
    return this.coins.find((coin) => coin.red && !coin.got)?.id ?? null;
  }
  get reducedMotion() {
    return effectiveReducedMotion(this.prefs, this.systemReducedMotion);
  }
  private buffer = 0;
  private prevGrounded = false;
  /** False after a wall kick until Pip leaves that wall, so one wall cannot be climbed by mashing. */
  private wallReady = true;
  private wallLatch = -1;
  private wallClear = 0;
  private contactWall = -1;
  private grip = -1;
  private regrip = 0;
  private steerX = 0;
  private steerZ = 0;
  private moveLessons = { hang: 0, climb: 0, lower: 0 };
  private get moves() { return this.context.moves; }
  promptDevice: InputDevice = "key";
  /** Set when storage throws. Null after a later write succeeds. */
  saveWarning: string | null = null;

  player = {
    pos: { x: 0, y: 2, z: 16 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    grounded: false,
    support: -1,
    coyote: 0,
    chain: 0 as 0 | 1 | 2,
    chainT: 0,
    action: "idle" as Action,
    actionT: 0,
    endlag: 0,
    stun: 0,
    slideT: 0,
    wallT: 0,
    wallX: 0,
    wallZ: 0,
    crouch: false,
    runPhase: 0,
    invuln: 0,
    health: 8,
    coins: 0,
  };

  constructor(
    storage?: StorageAccess | CampaignPersistence, camera: CameraRules = "smart", context: CampaignContext = m2Context,
  ) {
    this.context = context;
    this.manifest = context.campaign.objectives.map(({ id }) => id);
    this.level = levelFor(context, "keep");
    this.checkpoint = { ...this.level.spawn, id: "spawn", rank: 0, supportIndex: -1, r: 2 };
    this.legacyCamera = camera === "legacy";
    this.selectedCamera = camera === "smart" ? "smart" : "free";
    if (typeof storage === "object") {
      this.v2 = storage;
      const settings = storage.initial?.settings ?? DEFAULT_SETTINGS_V2;
      this.found = new Set(storage.initial?.stars ?? []);
      this.durableFound = new Set(this.found);
      this.legacy = new Set(storage.initial?.legacyAccess ?? []);
      this.muted = this.submittedMuted = settings.muted;
      this.saveWarning = storage.blocked;
      setMuted(this.muted);
      this.prefs = { v: 1, volume: settings.volume, reducedMotion: settings.reducedMotion, sensitivity: settings.sensitivity };
      this.prefsWarning = null;
      setVolume(this.prefs.volume);
      this.load("keep", false);
      return;
    }
    if (context.campaign.id !== "m2") throw new Error(`The ${context.campaign.id} campaign persists only through Save V2`);
    this.saves = new SaveRepository(this.manifest, storage);
    const loaded = this.saves.load();
    this.found = new Set(loaded.save.stars);
    if (loaded.warning === null) this.durableFound = new Set(loaded.save.stars);
    this.muted = loaded.save.muted;
    this.saveWarning = loaded.warning;
    setMuted(loaded.save.muted);
    this.preferences = new PrefsRepository(storage);
    const settings = this.preferences.load();
    this.prefs = settings.prefs;
    this.prefsWarning = settings.warning;
    setVolume(this.prefs.volume);
    this.load("keep", false);
  }

  private announce(text: string) {
    this.announcement = { id: (this.announcement?.id ?? 0) + 1, text };
  }

  get cameraMode(): CameraMode {
    return this.reducedMotion ? "free" : this.selectedCamera;
  }

  setCameraMode(mode: CameraMode) {
    if (this.legacyCamera || this.reducedMotion || mode === this.selectedCamera) return false;
    this.selectedCamera = mode;
    this.runCamera.steady = 0;
    this.pushHud(true);
    return true;
  }

  setSystemReducedMotion(reduced: boolean) {
    if (this.systemReducedMotion !== reduced) this.runCamera.steady = 0;
    this.systemReducedMotion = reduced;
    if (this.reducedMotion) this.shake = 0;
    this.pushHud(true);
  }

  private persist(announceResult = true) {
    if (this.v2) {
      this.submitV2();
      return;
    }
    const result = this.saves!.save({ v: 1, stars: [...this.found], muted: this.muted });
    if (result.ok) {
      const savedPendingProgress = result.save.stars.some((id) => this.found.has(id) && !this.durableFound.has(id));
      this.saveWarning = null;
      this.found = new Set(result.save.stars);
      this.durableFound = new Set(result.save.stars);
      for (const crest of this.stars) if (this.found.has(crest.id)) crest.got = true;
      if (announceResult && savedPendingProgress) this.announce("Progress saved.");
    } else {
      if (announceResult && this.saveWarning === null) this.announce(result.warning);
      this.saveWarning = result.warning;
    }
    this.pushHud(true);
  }

  retrySave() {
    if (this.v2) {
      this.submitV2();
      this.v2.retry();
      return;
    }
    this.persist();
  }

  /** Queue only what changed: new crests and an explicit mute change. Outcomes arrive through `applySave`. */
  private submitV2() {
    // A pending route crest may have opened G4. Its earlier request could
    // still fail, so the first finale submission must stand on its own.
    const finale = this.context.campaign.finale;
    const finishing = finale && this.found.has(finale) && !this.durableFound.has(finale) && !this.submitted.has(finale);
    const earned = [...this.found].filter((id) => !this.durableFound.has(id) && (finishing || !this.submitted.has(id)));
    const muted = this.muted !== this.submittedMuted;
    if (!earned.length && !muted) return;
    for (const id of earned) this.submitted.add(id);
    this.submittedMuted = this.muted;
    this.v2!.save({ ...(earned.length ? { earned } : {}), ...(muted ? { settings: { muted: this.muted } } : {}) });
  }

  /** Apply drained Save V2 outcomes at an event boundary, never mid-tick. */
  applySave(view: SaveView) {
    if (!this.v2) return;
    // A second tab can unlock a gate during the arrival prompt. Refresh that
    // prompt without replacing a movement lesson or extending its timer.
    const refreshGoal = this.context.stage === "integrated" && this.level.id === "keep" && this.tipT > 0 &&
      !this.tipLesson && this.tipText === this.courtyardGoal();
    const before = this.durableFound;
    const durable = view.durable?.stars ?? [];
    this.durableFound = new Set(durable);
    for (const id of durable) this.found.add(id);
    for (const crest of this.stars) if (this.found.has(crest.id)) crest.got = true;
    this.legacy = new Set(view.durable?.legacyAccess ?? []);
    const saved = durable.some((id) => !before.has(id) && this.submitted.has(id));
    const finale = this.context.campaign.finale;
    if (saved && finale && view.durable?.completed) {
      const collection = { ids: this.manifest, finale };
      const change = restorationChange(restoredCourt(before, collection), restoredCourt(this.durableFound, collection));
      if (change.finale && this.submitted.has(finale)) this.revealPending = true;
      if (change.complete) this.collectionPending = true;
    }
    for (const id of durable) this.submitted.delete(id);
    // A pending settings edit alone must not keep a resolved crest warning open.
    const outstanding = !!view.pending.earned?.length;
    const failure = saveFailure(view.warnings) ?? (outstanding && !saved ? this.saveWarning : null);
    if (failure && failure !== this.saveWarning) this.announce(failure);
    else if (!failure && saved) this.announce("Progress saved.");
    this.saveWarning = failure;
    if (refreshGoal) this.tipText = this.courtyardGoal() ?? "";
    // A write may fail after Return already opened a run-loss dialog.
    // Invalidate the previous choice before offering Retry or explicit leave.
    if (failure && this.pendingConfirm && !this.pendingConfirm.hasUnsavedProgress &&
        this.pendingConfirm.kind !== "restart") {
      this.pendingConfirm = {
        ...this.pendingConfirm, kind: "save-warning-return",
        token: ++this.confirmToken, hasUnsavedProgress: true,
      };
    }
    // The last optional crest can be in any course. On confirmation dismiss
    // just the warning, preserving any separate decision about leaving a run.
    if (this.pendingConfirm?.kind === "save-warning-return" &&
      !failure && view.durable && !outstanding && !this.submitted.size) {
      this.retireSaveWarning(this.pendingConfirm);
    }
    this.pushHud(true);
  }

  /** Preserve the crest dialog and the entire return trip. Start only on
   * safe ground, never in midair, over another menu or during a save prompt. */
  takeCelebration(): "victory" | "complete" | null {
    if ((!this.revealPending && !this.collectionPending) || this.mode !== "play" ||
      this.pendingConfirm || this.uiCaptured || !this.player.grounded) return null;
    if (this.revealPending) {
      if (this.level.id !== "keep" || this.player.support !== 0) return null;
      this.revealPending = false;
      return "victory";
    }
    this.collectionPending = false;
    return "complete";
  }

  updatePrefs(patch: PrefsPatch): boolean {
    if (this.v2) {
      const next = normalizePrefs({ ...this.prefs, ...patch }) ?? this.prefs;
      const changed = (["volume", "sensitivity", "reducedMotion"] as const).filter((field) => next[field] !== this.prefs[field]);
      this.prefs = next;
      this.prefsWarning = null;
      if (changed.length) this.v2.save({ settings: Object.fromEntries(changed.map((field) => [field, next[field]])) });
      setVolume(this.prefs.volume);
      if (this.reducedMotion) this.shake = 0;
      this.pushHud(true);
      return true;
    }
    const next = { ...this.prefs, ...patch };
    const result = this.preferences!.save(next);
    this.prefsWarning = result.ok ? null : result.warning;
    this.prefs = result.ok ? result.prefs : normalizePrefs(next) ?? this.prefs;
    setVolume(this.prefs.volume);
    if (this.reducedMotion) this.shake = 0;
    this.pushHud(true);
    return result.ok;
  }

  requestConfirm(kind: ConfirmKind): boolean {
    if (this.pendingConfirm) return true;
    const runProgress = hasRunProgress({
      reds: this.reds,
      redsCrestPending: this.redsCrestPending,
      masteryQualified: this.masteryQualified,
      masteryCrestPending: this.stars.some((s) => s.requiresMastery && !s.got && this.qualifiedFor(s.id)),
    });
    const hasUnsavedProgress = kind !== "restart" && this.saveWarning !== null;
    if (!runProgress && !hasUnsavedProgress) return false;
    this.pendingConfirm = {
      kind: hasUnsavedProgress ? "save-warning-return" : kind,
      token: ++this.confirmToken,
      hasUnsavedProgress,
      hasRunProgress: runProgress,
    };
    this.pushHud(true);
    return true;
  }

  private retireSaveWarning(pending: PendingConfirm) {
    this.pendingConfirm = pending.hasRunProgress ? {
      kind: this.mode === "crest" ? "crest-return" : "return-hub",
      token: ++this.confirmToken,
      hasUnsavedProgress: false,
      hasRunProgress: true,
    } : null;
  }

  confirmPending(token: number, choice: "execute" | "retry-save" = "execute"): boolean {
    const pending = this.pendingConfirm;
    if (!pending || pending.token !== token) return false;
    if (choice === "retry-save") {
      if (!pending.hasUnsavedProgress) return false;
      this.retrySave();
      if (this.v2) return true; // All V2 stages await readback in applySave.
      if (this.saveWarning) return false;
      this.retireSaveWarning(pending);
      this.pushHud(true);
      return true;
    }
    this.pendingConfirm = null;
    if (pending.kind === "restart") this.restart();
    else this.hub();
    return true;
  }

  cancelConfirm(): boolean {
    if (!this.pendingConfirm) return false;
    this.pendingConfirm = null;
    this.pushHud(true);
    return true;
  }

  continueFromCrest(): boolean {
    if (this.mode !== "crest" || this.pendingConfirm) return false;
    resumeAudioFromBackground();
    this.prepareExploration();
    this.mode = "play";
    this.crestName = null;
    this.crestId = null;
    this.pushHud(true);
    return true;
  }

  private prepareExploration() {
    this.practiceCue = null;
    this.practiceCueT = 0;
    this.recoveryPending = false;
    if (this.crestId === this.level.returnPortal?.requiredCrest) {
      this.meadowHint = "ring";
      this.tipLesson = null;
      this.tipText = "The ring under the gem leads to Skykeep.";
      this.tipT = 5;
    } else if (this.level.id === "meadow") {
      this.suggestMeadow();
    } else if (this.level.id === "keep") {
      this.tipLesson = null;
      this.tipText = this.courtyardGoal() ?? "Meadow Rise · Find the leaf gate left of the fountain.";
      this.tipT = 5;
    }
  }

  returnFromCrest(): boolean {
    if (this.mode !== "crest" || this.pendingConfirm) return false;
    if (!this.requestConfirm("crest-return")) this.hub();
    return true;
  }

  snapshot() {
    const p = this.player;
    return {
      mode: this.mode,
      course: this.level.id,
      tick: this.time,
      x: p.pos.x,
      y: p.pos.y,
      z: p.pos.z,
      vx: p.vel.x,
      vy: p.vel.y,
      vz: p.vel.z,
      grounded: p.grounded,
      action: p.action,
      health: p.health,
      coins: p.coins,
      reds: this.reds,
      found: [...this.found].sort(),
      durableFound: [...this.durableFound].sort(),
      muted: this.muted,
      saveWarning: this.saveWarning,
      pendingConfirm: this.pendingConfirm && { ...this.pendingConfirm },
      checkpointRank: this.checkpointRank,
      masteryQualified: this.masteryQualified,
      checkpoint: {
        x: this.checkpoint.x,
        y: this.checkpoint.y,
        z: this.checkpoint.z,
        yaw: this.checkpoint.yaw,
      },
      /** Course-local solid index under Pip, or -1. Not a content id. */
      support: p.support,
      /** Course-local solid index of the wall last touched, or -1. */
      wall: this.contactWall,
    };
  }

  /** State influencing future gameplay, not the mutable render adapter.
   * snapCam and fx are intentionally excluded: World consumes them.
   * Serialization is immediate at the recorder boundary; do not retain references.
   */
  replayState() {
    return {
      snapshot: this.snapshot(),
      player: this.player,
      camYaw: this.camYaw,
      moveYaw: this.moveYaw,
      camPitch: this.camPitch,
      camManual: this.camManual,
      // Pre-follow V2 recordings checksum the exact original object shape.
      ...(this.legacyCamera ? {} : { cameraMode: this.cameraMode, steering: { ...this.runCamera } }),
      prefs: this.prefs,
      confirmToken: this.confirmToken,
      buffer: this.buffer,
      prevGrounded: this.prevGrounded,
      wallReady: this.wallReady,
      wallLatch: this.wallLatch,
      wallClear: this.wallClear,
      coyoteSupport: this.coyoteSupport,
      longJump: this.longJump,
      wallPractice: this.wallPractice,
      // M2 binds no rules, so its hashed state keeps its exact shape.
      ...(this.attemptRules.length ? { attempts: [...this.attempts] } : {}),
      ...(this.moves ? { grip: this.grip, regrip: this.regrip } : {}),
      ...(this.v2 ? {
        submitted: [...this.submitted], submittedMuted: this.submittedMuted,
        revealPending: this.revealPending, collectionPending: this.collectionPending,
      } : {}),
      crestName: this.crestName,
      checkpointTrail: this.checkpointTrail.map(({ id }) => id),
      redNeed: this.redNeed,
      redAnnounced: this.redAnnounced,
      promptDevice: this.promptDevice,
      near: this.near?.course ?? null,
      solids: this.solids.map((s) => [s.ox, s.oy, s.oz, s.px, s.py, s.pz]),
      coins: this.coins.map((c) => [c.id, c.got, c.x, c.y, c.z]),
      stars: this.stars.map((s) => [s.id, s.got]),
      enemies: this.enemies.map((e) => [e.id, e.alive, e.deadT, e.x, e.y, e.z]),
    };
  }

  /** Match identities rather than totals. Two bits per objective preserve both
   * session and saved membership, including a same-count swap. Four gates and
   * every menu share one immutable snapshot until progress or grants change. */
  private progress() {
    let key = 0;
    for (const id of this.manifest) key = key * 4 + Number(this.found.has(id)) + 2 * Number(this.durableFound.has(id));
    const prior = this.progressCache;
    if (prior && key === prior.key && prior.legacy === this.legacy) return prior;
    const { campaign } = this.context;
    const gates = new Map<Destination, GateState>();
    for (const { destination } of campaign.gates) {
      gates.set(destination, gateState(campaign, destination, this.found, this.legacy));
    }
    return this.progressCache = {
      key, legacy: this.legacy, gates,
      found: this.manifest.filter(id => this.found.has(id)),
      durableFound: this.manifest.filter(id => this.durableFound.has(id)),
    };
  }

  /** The bound campaign's gate for `destination`, over this session's crests (pending included). */
  gateFor(destination: Destination): GateState {
    if (!this.v2) return gateState(this.context.campaign, destination, this.found, this.legacy);
    const gate = this.progress().gates.get(destination);
    if (!gate) throw new Error(`Campaign ${this.context.campaign.id} has no gate for ${destination}`);
    return gate;
  }

  load(id: CourseId, announce = true) {
    const level = levelFor(this.context, id);
    this.level = level;
    this.pendingConfirm = null;
    this.near = null;
    const practice = level.longJump;
    this.longJump = practice ? createLongJumpState(practice.fromSupport, practice.toSupport, practice.retainAfterRecovery) : null;
    this.wallPractice = { lastWall: -1, distinctCount: 0 };
    this.moveLessons = { hang: 0, climb: 0, lower: 0 };
    // Restart and exit both reload the course, which resets every attempt.
    this.attemptRules = this.context.attempts[id] ?? [];
    this.attempts = new Map(this.attemptRules.map(({ crestId }) => [crestId, { next: 0, qualified: false }]));
    this.practiceCue = null;
    this.practiceCueT = 0;
    this.solids = level.solids.map((s) => ({ ...s, ox: 0, oy: 0, oz: 0, px: 0, py: 0, pz: 0 }));
    this.coins = level.coins.map((c) => ({ ...c, red: Boolean(c.red), got: false }));
    this.stars = level.stars.map((s) => ({
      ...s,
      reds: s.reds ?? 0,
      got: this.found.has(s.id),
    }));
    this.enemies = level.enemies.map((e) => ({
      id: e.id,
      x: e.x,
      y: e.yTop + 0.36,
      z: e.z,
      ox: e.x,
      oz: e.z,
      yTop: e.yTop,
      range: e.range,
      speed: e.speed,
      axis: e.axis,
      alive: true,
      deadT: 0,
    }));
    this.reds = 0;
    this.redNeed = 8;
    this.redAnnounced = false;
    this.player.coins = 0;
    this.player.health = 8;
    this.player.invuln = 0;
    this.checkpoint = { ...level.spawn, id: "spawn", rank: 0, supportIndex: -1, r: 2 };
    this.checkpointRank = 0;
    this.checkpointTrail = [];
    this.placeAt(this.checkpoint);
    this.refreshColliders();
    this.shownCues.clear();
    this.queuedCue = null;
    this.recoveryPending = false;
    if (announce && this.mode === "play") this.bannerT = 2.6;
    this.showArrival();
    this.pushHud(true);
  }

  private showArrival() {
    const { level } = this;
    const goal = level.id === "keep" ? this.courtyardGoal() : null;
    this.tipLesson = goal === null ? level.arrivalLesson ?? null : null;
    this.tipText = goal ?? level.tip;
    // A return or Continue must not queue the original turn toward Meadow again.
    if (goal !== null) this.shownCues.add("keep-meadow-dir");
    this.meadowHint = null;
    this.tipT = this.mode === "play" ? (this.tipLesson ? 2 : this.tipText ? 5 : 0) : 0;
    if (level.id === "meadow") this.suggestMeadow();
  }

  private suggestMeadow() {
    this.tipLesson = null;
    this.tipText = "";
    this.meadowHint = "objective";
    this.tipT = 6;
  }

  private courtyardGoal() {
    if (!this.v2) return courtyardGoal(this.found, this.level.doors);
    const { finale, objectives } = this.context.campaign;
    if (this.context.stage === "integrated") {
      const next = nextCampaignGoal(this.context.campaign, this.progress().gates, this.found);
      if (!next) return this.found.size === this.durableFound.size ? "" :
        this.saveWarning ? "All crests earned. Retry save in the pause menu." : "All crests earned. Saving…";
      if (next.id === "meadow-summit") return null; // Preserve the first movement lesson and leaf bearing.
      if (next.id === finale) return "Crown of Skykeep is open. Find the crown on the east tower.";
      const name = levelFor(this.context, next.course).name;
      if (next.kind === "route") return `Take the ${next.course === "clouds" ? "middle" : "right"} gate to ${name} · ${next.name}.`;
      const locked = this.level.doors.find(d => !this.gateFor(d.course).open);
      if (locked) {
        const n = this.gateFor(locked.course).missingCount;
        if (n) return `${n} more ${n === 1 ? "crest" : "crests"} for ${locked.label}. Try ${next.name} in ${name}.`;
      }
      return `${name} · ${next.name}. Check the Course Journal for a hint.`;
    }
    if (finale && this.durableFound.has(finale)) {
      const next = objectives.find(o => !this.found.has(o.id));
      if (next) return `${levelFor(this.context, next.course).name} · ${next.name}. Check the Course Journal for a hint.`;
      return "";
    }
    if (!this.found.has("meadow-summit")) return null;
    for (const door of this.level.doors) {
      const route = this.context.campaign.objectives.find((o) => o.course === door.course && (o.kind === "route" || o.kind === "finale"));
      if (!route || this.found.has(route.id)) continue;
      const gate = this.gateFor(door.course);
      if (!gate.open) return `${door.label} needs ${gateRequirement(this.context.campaign, gate)}.`;
      if (door.course === "crown") return "Crown of Skykeep is open. Find the crown on the east tower.";
      return `Take the ${door.x === 0 ? "middle" : "right"} gate to ${door.label}.`;
    }
    return "";
  }

  private placeAt(sp: { x: number; y: number; z: number; yaw: number }) {
    this.fx.length = 0;
    this.effectEpoch++;
    this.grip = -1;
    this.regrip = 0;
    const p = this.player;
    p.pos.x = sp.x;
    p.pos.y = sp.y;
    p.pos.z = sp.z;
    p.vel.x = 0;
    p.vel.y = 0;
    p.vel.z = 0;
    p.yaw = sp.yaw;
    p.grounded = false;
    p.support = -1;
    p.action = "idle";
    p.actionT = 0;
    p.endlag = 0;
    p.stun = 0;
    p.slideT = 0;
    p.wallT = 0;
    p.chain = 0;
    p.chainT = 0;
    p.coyote = 0;
    this.coyoteSupport = -1;
    p.crouch = false;
    p.wallX = 0;
    p.wallZ = 0;
    this.buffer = 0;
    this.wallReady = true;
    this.wallLatch = -1;
    this.wallClear = 0;
    this.contactWall = -1;
    this.camYaw = sp.yaw;
    this.moveYaw = sp.yaw;
    this.camPitch = CHASE_CAMERA.restPitch;
    if (!this.legacyCamera) {
      this.runCamera.release();
      this.camManual = 0;
    }
    this.snapCam = true;
    this.prevGrounded = false;
  }

  start() {
    if (this.mode === "play") return;
    unlock({ enteringPlay: true });
    this.mode = "play";
    this.bannerT = 2.8;
    this.showArrival();
    this.snapCam = true;
    sfx.ui();
    this.pushHud(true);
  }

  resume() {
    if (!this.pendingConfirm && this.mode === "pause") {
      resumeAudioFromBackground();
      this.mode = "play";
      this.crestName = null;
      this.crestId = null;
      this.pushHud(true);
    }
  }

  pause() {
    if (this.mode !== "play" && this.mode !== "crest") return;
    // Back, tab suspension and graphics loss can all close the reward.
    // Prepare its guidance while the crest ID is known. Timers freeze in Pause.
    if (this.mode === "crest") this.prepareExploration();
    this.runCamera.release();
    this.mode = "pause";
    this.crestName = null;
    this.crestId = null;
    this.pushHud(true);
  }

  pauseAction(action: "resume" | "restart" | "hub") {
    if (this.mode !== "pause" || this.pendingConfirm) return false;
    if (action === "resume") this.resume();
    else if (!this.requestConfirm(action === "restart" ? "restart" : "return-hub")) {
      if (action === "restart") this.restart();
      else this.hub();
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    setMuted(this.muted);
    this.persist();
    if (!this.muted) {
      unlock();
      sfx.ui();
    }
    this.pushHud(true);
  }

  restart() {
    resumeAudioFromBackground();
    this.mode = "play";
    this.crestName = null;
    this.crestId = null;
    this.load(this.level.id, false);
    this.bannerT = 2.2;
    this.pushHud(true);
  }

  hub() {
    resumeAudioFromBackground();
    this.mode = "play";
    this.load(this.level.returnPortal?.destination ?? "keep", false);
    this.crestName = null;
    this.crestId = null;
    this.bannerT = 2.2;
    this.pushHud(true);
  }

  step(dt: number, first: boolean, input: TickSource) {
    this.promptDevice = input.device;
    if (this.pendingConfirm) return;
    if (this.mode === "play" || this.mode === "title") this.time += dt;
    this.shake = this.reducedMotion ? 0 : this.shake * Math.exp(-6 * dt);
    if (this.mode !== "play") {
      if (this.mode === "title") this.decorate(dt);
      if (first && !this.uiCaptured && (this.mode === "pause" || this.mode === "title")) {
        const a = input.sample();
        if (this.mode === "pause" && a.pausePressed) this.resume();
        if (this.mode === "title" && (a.jumpPressed || a.interactPressed)) this.start();
      }
      this.pushHud(false);
      return;
    }

    const a = input.sample();
    if (first && a.pausePressed) {
      this.pause();
      return;
    }
    this.stepPlay(dt, first, a, input);
    if (this.reducedMotion) this.shake = 0;
    this.pushHud(false);
  }

  private decorate(dt: number) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const w = Math.sin(this.time * e.speed);
      if (e.axis === "x") e.x = e.ox + w * e.range;
      else e.z = e.oz + w * e.range;
      e.y = e.yTop + 0.36 + Math.abs(Math.sin(this.time * 6 + e.ox)) * 0.05;
    }
    this.shiftPlatforms(dt);
  }

  private shiftPlatforms(dt: number) {
    void dt;
    for (const s of this.solids) {
      s.px = s.ox;
      s.py = s.oy;
      s.pz = s.oz;
      if (!s.move) continue;
      const phase = s.move.phase ?? 0;
      const w = Math.sin((this.time / s.move.period) * Math.PI * 2 + phase) * s.move.amp;
      s.ox = s.move.axis === "x" ? w : 0;
      s.oy = s.move.axis === "y" ? w : 0;
      s.oz = s.move.axis === "z" ? w : 0;
    }
    this.refreshColliders();
  }

  private refreshColliders() {
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      let c = this.colliders[i];
      if (!c) {
        c = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
        this.colliders[i] = c;
      }
      c.minX = s.min[0] + s.ox;
      c.minY = s.min[1] + s.oy;
      c.minZ = s.min[2] + s.oz;
      c.maxX = s.max[0] + s.ox;
      c.maxY = s.max[1] + s.oy;
      c.maxZ = s.max[2] + s.oz;
    }
    this.colliders.length = this.solids.length;
  }

  private stepPlay(dt: number, first: boolean, a: Actions, input: TickSource) {
    const p = this.player;
    if (this.grip >= 0 && !isAttached(p.action)) this.leaveAttached(true);
    const beforeCarry = this.grip >= 0 ? { ...p.pos } : undefined;
    this.shiftPlatforms(dt);
    const carried = p.support >= 0 ? p.support : this.grip;
    if (carried >= 0) {
      const s = this.solids[carried];
      if (s) {
        p.pos.x += s.ox - s.px;
        p.pos.y += s.oy - s.py;
        p.pos.z += s.oz - s.pz;
      }
    }
    this.clearReleasedOverlap();

    const standingOn = p.grounded ? p.support : -1;
    const atX = p.pos.x, atZ = p.pos.z;
    const viewAtStart = this.camYaw;
    let manual = input.looking || a.camLeft || a.camRight;
    if (first) {
      const look = input.consumeLook();
      if (look.x !== 0 || look.y !== 0) {
        manual = true;
        this.camYaw -= look.x * CHASE_CAMERA.mouseYawScale * this.prefs.sensitivity;
        this.camPitch = clamp(this.camPitch - look.y * CHASE_CAMERA.mousePitchScale * this.prefs.sensitivity,
          CHASE_CAMERA.minPitch, CHASE_CAMERA.maxPitch);
        this.camManual = CHASE_CAMERA.mouseHoldSeconds;
      }
    }
    if (a.camLeft) {
      this.camYaw += CHASE_CAMERA.keyYawSpeed * dt;
      this.camManual = CHASE_CAMERA.keyHoldSeconds;
    }
    if (a.camRight) {
      this.camYaw -= CHASE_CAMERA.keyYawSpeed * dt;
      this.camManual = CHASE_CAMERA.keyHoldSeconds;
    }
    const stick = input.stickLook;
    if (stick.x !== 0 || stick.y !== 0) {
      manual = true;
      this.camYaw -= stick.x * CHASE_CAMERA.stickYawSpeed * dt * this.prefs.sensitivity;
      this.camPitch = clamp(this.camPitch - stick.y * CHASE_CAMERA.stickPitchSpeed * dt * this.prefs.sensitivity,
        CHASE_CAMERA.minPitch, CHASE_CAMERA.maxPitch);
      this.camManual = CHASE_CAMERA.stickHoldSeconds;
    }
    if (a.camResetPressed) {
      this.camYaw = p.yaw;
      this.camPitch = CHASE_CAMERA.restPitch;
      this.camManual = 0;
      this.runCamera.steady = 0;
    }
    if (this.legacyCamera) {
      if (a.camResetPressed || !input.looking) this.moveYaw = this.camYaw;
      this.camManual = Math.max(0, this.camManual - dt);
    } else {
      this.camManual = manual && !a.camResetPressed ? FOLLOW.manualSeconds : Math.max(0, this.camManual - dt);
    }

    p.crouch = a.crouch;
    p.actionT += dt;
    p.endlag = Math.max(0, p.endlag - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.wallT = Math.max(0, p.wallT - dt);
    if (p.grounded) p.chainT = Math.max(0, p.chainT - dt);
    if (p.grounded) {
      p.coyote = TUNE.coyote;
      this.coyoteSupport = p.support;
    } else p.coyote = Math.max(0, p.coyote - dt);
    this.regrip = Math.max(0, this.regrip - dt);

    const length = Math.hypot(a.moveX, a.moveY);
    const mag = Math.min(1, length);
    const inv = length > 0 ? 1 / length : 0;
    if (!this.legacyCamera) {
      // Sliding uses normalized directional input even below the run threshold.
      const threshold = p.action === "slide" ? MOVEMENT_RULES.directionDeadzone : MOVEMENT_RULES.runDeadzone;
      this.runCamera.steer(this, viewAtStart, a.moveX * inv, a.moveY * inv, mag > threshold);
    }
    let wx = 0;
    let wz = 0;
    if (mag > MOVEMENT_RULES.directionDeadzone) {
      const lx = this.legacyCamera ? a.moveX * inv : this.runCamera.x;
      const ly = this.legacyCamera ? a.moveY * inv : this.runCamera.y;
      const fx = -Math.sin(this.moveYaw);
      const fz = -Math.cos(this.moveYaw);
      const rx = Math.cos(this.moveYaw);
      const rz = -Math.sin(this.moveYaw);
      wx = fx * ly + rx * lx;
      wz = fz * ly + rz * lx;
    }
    this.steerX = mag > MOVEMENT_RULES.runDeadzone ? wx : 0;
    this.steerZ = mag > MOVEMENT_RULES.runDeadzone ? wz : 0;

    const jumpLike =
      p.action === "jump" ||
      p.action === "double" ||
      p.action === "triple" ||
      p.action === "back" ||
      p.action === "wall";

    let prevG = p.grounded, vx = 0, vy = 0, vz = 0, incomingY = 0;
    if (this.grip < 0 && this.moves?.climb && this.buffer <= 0 && !a.jumpSeq.includes(true)) this.tryLower();
    if (this.grip >= 0) {
      prevG = false;
      this.stepAttached(dt, a, wx, wz, mag, beforeCarry);
    } else {
      if (p.action === "slide") {
        p.slideT -= dt;
        if (p.slideT <= 0) p.action = "idle";
      }

      if (a.crouchPressed && !p.grounded && p.action !== "pound" && p.action !== "dive" && p.action !== "slide") {
        if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "override");
        this.attempt({ kind: "override" });
        p.action = "pound";
        p.actionT = 0;
        p.vel.x *= MOVEMENT_RULES.poundSpeedRetention;
        p.vel.z *= MOVEMENT_RULES.poundSpeedRetention;
        p.vel.y = TUNE.poundV;
        sfx.drop();
      }

      if (a.attackPressed && p.action !== "pound" && p.action !== "dive" && p.action !== "slide") {
        const hs = Math.hypot(p.vel.x, p.vel.z);
        if (hs > MOVEMENT_RULES.diveMinSpeed) {
          if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "override");
          this.attempt({ kind: "override" });
          const ix = p.vel.x / hs;
          const iz = p.vel.z / hs;
          p.vel.x = ix * TUNE.diveSpeed;
          p.vel.z = iz * TUNE.diveSpeed;
          p.vel.y = Math.max(p.vel.y, TUNE.diveV);
          p.action = "dive";
          p.actionT = 0;
          p.grounded = false;
          sfx.dive();
        }
      }

      this.playJumps(a.jumpSeq, wx, wz, dt);

      const rising = p.vel.y > 0;
      const hold = a.jump && rising && jumpLike;
      const g = !rising ? TUNE.gFall : hold ? TUNE.gRise : TUNE.gRise * MOVEMENT_RULES.jumpReleaseGravityScale;
      if (p.action !== "pound" || p.vel.y > TUNE.poundV + MOVEMENT_RULES.poundTerminalSlack) p.vel.y -= g * dt;
      else p.vel.y = TUNE.poundV;

      const target = TUNE.run * mag;
      const steerLock = p.action === "dive" || p.action === "long" || p.action === "pound" || p.stun > 0;
      if (p.grounded && p.endlag <= 0 && p.action !== "pound") {
        if (p.action === "slide") {
          p.vel.x = approach(p.vel.x, wx * MOVEMENT_RULES.slideSpeed, MOVEMENT_RULES.slideAcceleration * dt);
          p.vel.z = approach(p.vel.z, wz * MOVEMENT_RULES.slideSpeed, MOVEMENT_RULES.slideAcceleration * dt);
          p.vel.x *= 1 - MOVEMENT_RULES.slideFriction * dt;
          p.vel.z *= 1 - MOVEMENT_RULES.slideFriction * dt;
        } else if (!steerLock && mag > MOVEMENT_RULES.runDeadzone) {
          p.vel.x = approach(p.vel.x, wx * target, TUNE.accel * dt);
          p.vel.z = approach(p.vel.z, wz * target, TUNE.accel * dt);
          if (p.action === "idle" || p.action === "run" || p.action === "bonk") p.action = "run";
        } else if (!steerLock) {
          p.vel.x = approach(p.vel.x, 0, TUNE.friction * dt);
          p.vel.z = approach(p.vel.z, 0, TUNE.friction * dt);
          if (p.action === "run") p.action = "idle";
        }
      } else if (!p.grounded && p.action !== "pound" && !steerLock && mag > MOVEMENT_RULES.runDeadzone) {
        const rate = p.action === "long" || p.action === "dive" ? 3 : TUNE.airAccel;
        p.vel.x = approach(p.vel.x, wx * TUNE.run * mag, rate * dt);
        p.vel.z = approach(p.vel.z, wz * TUNE.run * mag, rate * dt);
      }

      if (mag > MOVEMENT_RULES.steerDeadzone && p.stun <= 0 && p.action !== "dive" && p.action !== "slide" && p.action !== "long" && p.action !== "back") {
        const face = Math.atan2(-wx, -wz);
        p.yaw = dampAngle(p.yaw, face, p.grounded ? MOVEMENT_RULES.groundTurnRate : MOVEMENT_RULES.airTurnRate, dt);
      } else if (p.action === "dive" || p.action === "slide" || p.action === "long") {
        const hs = Math.hypot(p.vel.x, p.vel.z);
        if (hs > 0.4) p.yaw = dampAngle(p.yaw, Math.atan2(-p.vel.x / hs, -p.vel.z / hs), MOVEMENT_RULES.lockedTurnRate, dt);
      }

      prevG = p.grounded;
      vx = p.vel.x; vy = p.vel.y; vz = p.vel.z;
      this.moveAxis("x", p.vel.x * dt);
      if (this.grip < 0) this.moveAxis("z", p.vel.z * dt);
      this.settleWall(dt);
      // A sideways ledge recovery can already have zeroed vertical speed.
      incomingY = !prevG && p.grounded ? vy : p.vel.y;
      if (this.grip < 0) {
        this.moveY(p.vel.y * dt);
        this.snapGround();
      }
    }

    if (standingOn >= 0 && (!prevG || !p.grounded)) {
      this.emit(surfaceContact("departure", this.level.id, standingOn, this.solids[standingOn],
        atX, atZ, p.yaw, { x: vx, y: Math.max(0, vy), z: vz }, dt));
    }
    if (!prevG && p.grounded) {
      if (p.action !== "mantle" && p.action !== "climb") {
        this.emit(surfaceContact("impact", this.level.id, p.support, this.solids[p.support],
          p.pos.x, p.pos.z, p.yaw, { x: vx, y: incomingY, z: vz }, dt));
      }
      this.attempt({ kind: "land", support: p.support, preLandAction: p.action });
      if (this.longJump) {
        const landing = landLongJumpAttempt(this.longJump, p.action, p.support);
        this.longJump = landing.state;
        if (this.level.id === "meadow" && !this.found.has("meadow-mastery")) {
          if (landing.justQualified) {
            const message = "Timber Trail qualified. Walk to the crest.";
            this.showPractice(message);
            this.announce(message);
          } else if (this.solids[p.support]?.mat === "grass" &&
            (this.coyoteSupport === this.longJump.fromSupport || this.coyoteSupport === this.longJump.toSupport)) {
            this.meadowHint = null;
            this.tipLesson = null;
            this.practiceCue = null;
            this.practiceCueT = 0;
            this.tipText = this.masteryQualified ? TIMBER_QUALIFIED : "Go around the side and climb the wooden steps to retry.";
            this.tipT = 5;
            this.announce(this.tipText);
          }
        } else if (landing.justQualified && this.level.id === "keep") {
          this.showPractice("Long-jump practice complete");
        }
      }
      this.onLand();
    }
    this.prevGrounded = p.grounded;

    if (!this.legacyCamera) {
      this.runCamera.follow(this,
        this.cameraMode === "smart" && !manual && !a.camResetPressed && p.grounded &&
        p.action === "run" && !this.solids[p.support]?.move && mag > MOVEMENT_RULES.steerDeadzone,
        p.vel.x, p.vel.z, dt);
    } else if (this.camManual <= 0 && !input.looking) {
      const steering = mag > MOVEMENT_RULES.steerDeadzone;
      const moving = Math.hypot(p.vel.x, p.vel.z) > CHASE_CAMERA.movingSpeedThreshold && p.grounded;
      if (moving && !steering) {
        const diff = wrap(p.yaw - this.camYaw);
        this.camYaw += clamp(diff, -CHASE_CAMERA.idleYawSpeed * dt, CHASE_CAMERA.idleYawSpeed * dt);
      }
      if (!steering) {
        const maxStep = CHASE_CAMERA.idlePitchSpeed * dt;
        this.camPitch += clamp(CHASE_CAMERA.restPitch - this.camPitch, -maxStep, maxStep);
      }
    }

    const priorStep = Math.floor(p.runPhase / Math.PI);
    p.runPhase += Math.hypot(p.vel.x, p.vel.z) * dt * 2.1;
    if (p.grounded && p.action === "run" && Math.floor(p.runPhase / Math.PI) !== priorStep) {
      sfx.step(this.solids[p.support]?.mat);
      if (prevG && p.support >= 0) {
        this.emit(surfaceContact("footstep", this.level.id, p.support, this.solids[p.support],
          p.pos.x, p.pos.z, p.yaw, p.vel, dt));
      }
    }
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.tipT = Math.max(0, this.tipT - dt);
    this.practiceCueT = Math.max(0, this.practiceCueT - dt);
    if (this.practiceCueT === 0) this.practiceCue = null;
    this.touchCues();

    this.touchActors();
    this.touchCoins();
    const crestEarnedThisTick = this.touchStars();
    this.findNearbyDoor();
    const door = this.near && this.gateFor(this.near.course);
    const interaction = resolveTickInteraction({
      crestEarnedThisTick, mode: this.mode, interactPressed: a.interactPressed, portalEligible: this.portalEligible(),
      doorEligible: door?.open === true, transitionLocked: this.pendingConfirm !== null,
    });
    if (interaction === "portal") {
      if (!this.requestConfirm("return-hub")) this.hub();
      return;
    }
    if (interaction === "door" && this.near) {
      this.load(this.near.course, false);
      this.bannerT = 2.6;
      sfx.ready();
    }
    if (interaction === "none" && a.interactPressed && this.near && door?.open === false) {
      const { label } = this.near;
      sfx.denied();
      this.announce(`${label} needs ${gateRequirement(this.context.campaign, door)}`);
    }
    this.touchCheckpoints();

    if (p.pos.y < this.level.killY) {
      const down = this.damage(HAZARD_TUNE.fallDamage, 0, 0, 0);
      if (!down) this.respawn();
    }
    if (this.level.lava) {
      const feet = p.pos.y - TUNE.halfY;
      const lava = HAZARD_TUNE.lava;
      if (feet < lava.feetHeight) {
        // The high stair has no shore to return to after a rebound. Restore the
        // last safe footing even during invulnerability. A fatal hit already did.
        if (this.level.lavaRecovery === "checkpoint") {
          if (!this.damage(lava.damage, 0, 0, 0)) this.respawn();
        } else this.damage(lava.damage, Math.sign(p.pos.x) * lava.knockbackX, lava.knockbackY, 0);
      }
    }

    for (const e of this.enemies) {
      if (!e.alive) {
        e.deadT += dt;
        e.y -= dt * 1.4;
        continue;
      }
      const w = Math.sin(this.time * e.speed);
      if (e.axis === "x") e.x = e.ox + w * e.range;
      else e.z = e.oz + w * e.range;
      e.y = e.yTop + 0.36 + Math.abs(Math.sin(this.time * 7)) * 0.06;
    }
  }

  /** A wall contact may turn into a grip only after the ordinary step-up declines it. */
  private tryAttach(hit: number): boolean {
    const p = this.player;
    // An unconsumed Jump keeps its normal wall-kick window on contact.
    if (!this.moves || this.grip >= 0 || this.regrip > 0 || p.stun > 0 || this.buffer > 0) return false;
    const solid = this.solids[hit], box = this.colliders[hit];
    const nx = p.wallX, nz = p.wallZ;
    if (this.moves.climb && !solid.move && climbs(solid, nx, nz) &&
      p.action !== "dive" && p.action !== "pound" && p.action !== "hurt" &&
      (!p.grounded || ((p.action === "idle" || p.action === "run") &&
        -(this.steerX * nx + this.steerZ * nz) >= CLIMB_TUNE.pushThreshold))) {
      const span = faceSpan(box, nx, nz, BODY);
      const feet = climbFeet(box);
      const along = clamp(nx !== 0 ? p.pos.z : p.pos.x, span.min, span.max);
      const pose = hangPose(box, nx, nz, along, BODY);
      pose.y = clamp(p.pos.y - BODY.halfY, feet.min, feet.max) + BODY.halfY;
      this.separateSupportContact(pose, feet.max + BODY.halfY);
      if (fits(pose, this.colliders, BODY)) {
        this.attach(hit, pose, "climb");
        this.moveLessons.climb++;
        sfx.grab();
        return true;
      }
    }
    if (!this.moves.ledgeGrab || p.grounded || !CATCHES.has(p.action) || p.vel.y > 0 ||
      this.level.wallPracticeSupports?.includes(hit)) return false;
    const pose = grabPose(box, this.colliders, nx, nz, p.pos, CONTACT_TUNE.ledgeAirMaxRise, BODY);
    if (!pose) return false;
    this.attach(hit, pose.hang, "ledge");
    this.moveLessons.hang++;
    sfx.grab();
    return true;
  }

  private attach(hit: number, pose: Vec, action: "ledge" | "climb" | "lower") {
    const p = this.player;
    this.grip = hit;
    Object.assign(p.pos, pose);
    p.vel.x = p.vel.y = p.vel.z = 0;
    p.yaw = Math.atan2(p.wallX, p.wallZ);
    p.grounded = false;
    p.support = -1;
    p.coyote = 0;
    this.buffer = 0;
    p.action = action;
    p.actionT = 0;
    if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "override");
    this.attempt({ kind: "override" });
  }

  private leaveAttached(cooldown = false) {
    this.grip = -1;
    this.player.wallT = 0;
    this.contactWall = -1;
    this.buffer = 0;
    if (cooldown) this.regrip = CLIMB_TUNE.regripSeconds;
    if (this.player.grounded) this.settleWall(0);
  }

  /** Ground snap can round the feet slightly below the supporting surface. */
  private separateSupportContact(pose: Vec, ceiling = Infinity) {
    const p = this.player;
    const floor = p.grounded ? this.colliders[p.support] : undefined;
    if (!floor) return;
    const penetration = floor.maxY - (pose.y - BODY.halfY);
    if (penetration > 0 && penetration <= CONTACT_TUNE.separation) {
      pose.y = Math.min(ceiling, floor.maxY + BODY.halfY + CONTACT_TUNE.separation);
    }
  }

  private release(previous?: Vec) {
    const p = this.player;
    const pose = { ...p.pos };
    this.separateSupportContact(pose);
    const clear = resolveClearPose(pose, this.colliders, BODY, previous);
    p.grounded = false;
    p.support = -1;
    p.coyote = 0;
    this.leaveAttached(true);
    p.action = "idle";
    p.actionT = 0;
    p.vel.x = p.vel.y = p.vel.z = 0;
    if (clear) Object.assign(p.pos, clear);
    else this.respawn();
  }

  /** A moving obstacle can keep pushing Pip after a squeeze has released his grip. */
  private clearReleasedOverlap() {
    const p = this.player;
    if (!this.moves || this.grip >= 0 || this.regrip <= 0 || p.action === "wall") return;
    const body = this.body();
    if (!this.colliders.some((box, index) => index !== p.support && this.solids[index].move && overlap(body, box))) return;
    const pose = { ...p.pos };
    this.separateSupportContact(pose);
    const clear = resolveClearPose(pose, this.colliders, BODY);
    if (!clear) {
      this.respawn();
      return;
    }
    Object.assign(p.pos, clear);
    const support = this.colliders[p.support];
    if (p.grounded && (!support || !this.overCenter(support) ||
      Math.abs(p.pos.y - (support.maxY + BODY.halfY)) > CONTACT_TUNE.ledgeSeparation)) {
      p.grounded = false;
      p.support = -1;
      p.coyote = 0;
    }
    this.regrip = CLIMB_TUNE.regripSeconds;
  }

  private tryLower(): boolean {
    const p = this.player;
    if (!p.grounded || (p.action !== "idle" && p.action !== "run") ||
      p.endlag > 0 || p.stun > 0 || this.regrip > 0 || !p.crouch) return false;
    const hit = p.support;
    const solid = this.solids[hit], box = this.colliders[hit];
    if (!solid?.climb || solid.move || !this.overCenter(box)) return false;
    for (const face of solid.climb) {
      const { nx, nz } = normalOf(face);
      if (this.steerX * nx + this.steerZ * nz < CLIMB_TUNE.pushThreshold) continue;
      const distance = nx > 0 ? box.maxX - p.pos.x : nx < 0 ? p.pos.x - box.minX :
        nz > 0 ? box.maxZ - p.pos.z : p.pos.z - box.minZ;
      if (distance > CLIMB_TUNE.lowerReach) continue;
      const span = faceSpan(box, nx, nz, BODY);
      const along = clamp(nx !== 0 ? p.pos.z : p.pos.x, span.min, span.max);
      const hang = hangPose(box, nx, nz, along, BODY);
      const stand = standPose(box, nx, nz, along, BODY);
      if (!fits(hang, this.colliders, BODY) || !canMantle(this.colliders, hang, stand, BODY)) continue;
      p.wallX = nx;
      p.wallZ = nz;
      this.attach(hit, stand, "lower");
      this.moveLessons.lower++;
      sfx.mantle();
      return true;
    }
    return false;
  }

  private beginMantle() {
    this.player.action = "mantle";
    this.player.actionT = 0;
    sfx.mantle();
  }

  private kickOff(seq: boolean[], wx: number, wz: number, dt: number): boolean {
    this.playJumps(seq, wx, wz, dt);
    if (this.player.action === "wall") return true;
    this.buffer = 0;
    return false;
  }

  private stepAttached(dt: number, a: Actions, wx: number, wz: number, mag: number, beforeCarry?: Vec) {
    const p = this.player;
    const box = this.colliders[this.grip];
    const nx = p.wallX, nz = p.wallZ;
    const along = nx !== 0 ? p.pos.z : p.pos.x;
    const hang = hangPose(box, nx, nz, along, BODY);
    const stand = standPose(box, nx, nz, along, BODY);
    const push = mag > MOVEMENT_RULES.runDeadzone ? -(wx * nx + wz * nz) : 0;
    const jump = a.jumpSeq.includes(true);
    p.yaw = Math.atan2(nx, nz);
    p.vel.x = p.vel.y = p.vel.z = 0;
    this.buffer = 0;
    this.settleWall(dt);
    this.contactWall = this.grip;
    if (this.wallReady) p.wallT = MOVEMENT_RULES.wallContactSeconds;

    // A moving collider can squeeze Pip while carrying him, including during a pull-up.
    if (this.overlapsAny() >= 0) {
      this.release(beforeCarry);
      return;
    }
    if (p.action === "mantle" || p.action === "lower") {
      const t = Math.min(1, p.actionT / CLIMB_TUNE.mantleSeconds);
      const pose = mantlePose(hang, stand, p.action === "mantle" ? t : 1 - t);
      if (!fits(pose, this.colliders, BODY)) {
        this.release();
        return;
      }
      Object.assign(p.pos, pose);
      if (t >= 1) {
        if (p.action === "mantle") {
          const support = mantleSupport(this.colliders, stand, BODY);
          if (support < 0) this.release();
          else {
            p.grounded = true;
            p.support = support;
            this.leaveAttached();
          }
        } else {
          p.action = "climb";
          p.actionT = 0;
        }
      }
      return;
    }
    if (a.attackPressed || a.crouchPressed) {
      this.release();
      return;
    }
    if (p.action === "ledge") {
      if (jump && push <= -CLIMB_TUNE.pushThreshold) {
        this.kickOff(a.jumpSeq, wx, wz, dt);
        return;
      }
      if ((jump || (push >= CLIMB_TUNE.pushThreshold && p.actionT >= CLIMB_TUNE.hangHoldSeconds)) &&
        canMantle(this.colliders, hang, stand, BODY)) {
        this.beginMantle();
        return;
      }
      if (push < CLIMB_TUNE.pushThreshold) p.actionT = 0;
      if (fits(hang, this.colliders, BODY)) Object.assign(p.pos, hang);
      else this.release();
      return;
    }
    if (p.action === "climb") {
      if (jump && this.kickOff(a.jumpSeq, wx, wz, dt)) return;
      const side = mag > MOVEMENT_RULES.runDeadzone ? (nx !== 0 ? wz : wx) : 0;
      const vy = push >= CLIMB_TUNE.axisDeadband ? CLIMB_TUNE.climbUp * push * mag :
        push <= -CLIMB_TUNE.axisDeadband ? CLIMB_TUNE.climbDown * push * mag : 0;
      const vt = Math.abs(side) >= CLIMB_TUNE.axisDeadband ? CLIMB_TUNE.climbSide * side * mag : 0;
      const axis = nx !== 0 ? "z" : "x";
      const span = faceSpan(box, nx, nz, BODY);
      const startY = p.pos.y;
      p.pos[axis] = clamp(along + vt * dt, span.min, span.max);
      if (this.overlapsAny() >= 0) p.pos[axis] = along;
      this.moveY(vy * dt);
      if (p.grounded) {
        this.separateSupportContact(p.pos);
        if (this.overlapsAny() >= 0) this.release({ ...p.pos, y: startY });
        else this.leaveAttached();
        return;
      }
      const feet = climbFeet(box);
      const top = feet.max + BODY.halfY;
      p.pos.y = Math.min(p.pos.y, top);
      // A ledge can overlap the body without supporting its centre. Stop
      // against that obstruction instead of releasing from an embedded pose.
      if (this.overlapsAny() >= 0) p.pos.y = startY;
      if (p.pos.y - BODY.halfY < feet.min) {
        this.release();
        return;
      }
      if (p.pos.y >= top && push >= CLIMB_TUNE.pushThreshold) {
        const currentAlong = p.pos[axis];
        const topHang = hangPose(box, nx, nz, currentAlong, BODY);
        const topStand = standPose(box, nx, nz, currentAlong, BODY);
        if (canMantle(this.colliders, topHang, topStand, BODY)) this.beginMantle();
      }
      const priorStep = Math.floor(p.runPhase / Math.PI);
      p.runPhase += (Math.abs(p.pos.y - startY) + Math.abs(p.pos[axis] - along)) * 2.1;
      if (Math.floor(p.runPhase / Math.PI) !== priorStep) sfx.step(this.solids[this.grip].mat);
    }
  }

  private playJumps(seq: boolean[], wx: number, wz: number, dt: number) {
    let pressed = false;
    const p = this.player;
    for (const down of seq) {
      if (down) {
        pressed = true;
        this.buffer = TUNE.buffer;
        this.tryJump(wx, wz);
      } else if (p.vel.y > 0 && this.risingJump()) {
        p.vel.y *= MOVEMENT_RULES.jumpReleaseVelocityScale;
      }
    }
    if (!pressed) {
      this.buffer = Math.max(0, this.buffer - dt);
      this.tryJump(wx, wz);
    }
  }

  private risingJump() {
    const action = this.player.action;
    return action === "jump" || action === "double" || action === "triple" || action === "back" || action === "wall";
  }

  /** Same-wall contact does not rearm. A different wall does. Clear air does, after a short gap. */
  private settleWall(dt: number) {
    const p = this.player;
    if (p.grounded) {
      this.wallReady = true;
      this.wallLatch = -1;
      this.wallClear = 0;
      return;
    }
    const hit = this.wallHit(p.pos.y - TUNE.halfY);
    if (hit < 0) {
      this.wallClear += dt;
      if (this.wallClear >= MOVEMENT_RULES.wallRearmSeconds) {
        this.wallReady = true;
        this.wallLatch = -1;
      }
      return;
    }
    this.wallClear = 0;
    if (this.wallLatch < 0 || hit !== this.wallLatch) this.wallReady = true;
  }

  private tryJump(wx: number, wz: number) {
    if (this.buffer <= 0) return;
    const p = this.player;
    const grounded = p.grounded || p.coyote > 0;
    if (!grounded) {
      if (p.wallT > 0 && p.action !== "pound" && this.wallReady) {
        p.vel.x = p.wallX * TUNE.wallSpeed;
        p.vel.z = p.wallZ * TUNE.wallSpeed;
        p.vel.y = TUNE.wallV;
        p.action = "wall";
        p.actionT = 0;
        p.wallT = 0;
        if (this.moves) {
          this.grip = -1;
          this.regrip = CLIMB_TUNE.regripSeconds;
        }
        this.wallReady = false;
        this.wallLatch = this.contactWall;
        if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "override");
        this.attempt({ kind: "kick", support: this.contactWall });
        if (this.level.wallPracticeSupports) {
          const practice = recordWallKick(this.wallPractice, this.contactWall, this.level.wallPracticeSupports);
          this.wallPractice = practice.state;
          if (practice.alternatingSuccess) this.showPractice("Wall-kick practice complete");
        }
        this.wallClear = 0;
        this.buffer = 0;
        p.grounded = false;
        sfx.jump("wall");
      }
      return;
    }
    if (p.endlag > 0) return;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    if (p.crouch && speed > MOVEMENT_RULES.longJumpMinSpeed) {
      const s = Math.max(speed, TUNE.longSpeed);
      const dirx = speed > MOVEMENT_RULES.longJumpDirectionMinSpeed ? p.vel.x / speed : wx || fx;
      const dirz = speed > MOVEMENT_RULES.longJumpDirectionMinSpeed ? p.vel.z / speed : wz || fz;
      const dl = Math.hypot(dirx, dirz) || 1;
      p.vel.x = (dirx / dl) * s;
      p.vel.z = (dirz / dl) * s;
      p.vel.y = TUNE.longV;
      p.action = "long";
    } else if (p.crouch) {
      p.vel.x = -fx * TUNE.backSpeed;
      p.vel.z = -fz * TUNE.backSpeed;
      p.vel.y = TUNE.backV;
      p.action = "back";
    } else if (p.chain === 2 && p.chainT > 0) {
      p.vel.y = TUNE.tripleV;
      p.vel.x += fx * TUNE.tripleBoost;
      p.vel.z += fz * TUNE.tripleBoost;
      p.action = "triple";
      p.chain = 0;
      p.chainT = 0;
    } else if (p.chain === 1 && p.chainT > 0) {
      p.vel.y = TUNE.doubleV;
      p.action = "double";
    } else {
      p.vel.y = TUNE.jumpV;
      p.action = "jump";
    }
    if (this.longJump) this.longJump = beginLongJumpAttempt(this.longJump, p.grounded ? p.support : this.coyoteSupport, p.action);
    this.attempt({ kind: "launch", support: p.grounded ? p.support : this.coyoteSupport, action: p.action });
    p.actionT = 0;
    p.grounded = false;
    p.coyote = 0;
    this.buffer = 0;
    sfx.jump(p.action);
  }

  private emit(fx: Fx) {
    this.fx.push(fx);
    if (this.fx.length > 24) this.fx.shift();
  }

  private onLand() {
    const p = this.player;
    const from = p.action;
    const attachedArrival = from === "mantle" || from === "climb";
    if (!attachedArrival) this.shake = Math.max(this.shake, from === "pound" ? 0.2 : from === "triple" || from === "long" ? 0.08 : 0.05);
    if (from === "pound") {
      sfx.pound();
      this.poundAoe();
      p.endlag = MOVEMENT_RULES.poundEndlag;
      p.action = "idle";
    } else if (from === "dive") {
      sfx.land(this.solids[p.support]?.mat);
      p.action = "slide";
      p.slideT = MOVEMENT_RULES.slideSeconds;
    } else {
      if (!attachedArrival) sfx.land(this.solids[p.support]?.mat);
      if (from === "jump" || from === "wall") {
        p.chain = 1;
        p.chainT = TUNE.chain;
      } else if (from === "double") {
        p.chain = 2;
        p.chainT = TUNE.chain;
      } else {
        p.chain = 0;
        p.chainT = 0;
      }
      if (from !== "slide") p.action = "idle";
    }
  }

  private poundAoe() {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - p.pos.x, e.z - p.pos.z);
      if (d < 2.3 && Math.abs(e.y - (p.pos.y - TUNE.halfY)) < 1.4) this.killEnemy(e, true);
    }
  }

  private body(): Aabb {
    const p = this.player.pos;
    return {
      minX: p.x - TUNE.halfX,
      maxX: p.x + TUNE.halfX,
      minY: p.y - TUNE.halfY,
      maxY: p.y + TUNE.halfY,
      minZ: p.z - TUNE.halfX,
      maxZ: p.z + TUNE.halfX,
    };
  }

  private overlapsAny(ignore?: number) {
    const b = this.body();
    for (let i = 0; i < this.colliders.length; i++) {
      if (i === ignore) continue;
      if (overlap(b, this.colliders[i])) return i;
    }
    return -1;
  }

  private overCenter(a: Aabb) {
    const p = this.player.pos;
    return p.x > a.minX && p.x < a.maxX && p.z > a.minZ && p.z < a.maxZ;
  }

  private moveY(delta: number) {
    const p = this.player;
    const startY = p.pos.y;
    p.pos.y += delta;
    p.grounded = false;
    p.support = -1;

    if (delta < 0) {
      const oldFeet = startY - TUNE.halfY;
      const newFeet = p.pos.y - TUNE.halfY;
      let best = -1;
      let bestY = -Infinity;
      for (let i = 0; i < this.colliders.length; i++) {
        const a = this.colliders[i];
        if (!this.overCenter(a)) continue;
        if (a.maxY <= oldFeet + CONTACT_TUNE.sweepFeetSlack && a.maxY >= newFeet - CONTACT_TUNE.sweepEndSlack && a.maxY > bestY) {
          bestY = a.maxY;
          best = i;
        }
      }
      if (best >= 0) {
        p.pos.y = bestY + TUNE.halfY;
        p.vel.y = 0;
        p.grounded = true;
        p.support = best;
      }
    }

    for (let n = 0; n < CONTACT_TUNE.resolveIterations; n++) {
      const hit = this.overlapsAny();
      if (hit < 0) break;
      const a = this.colliders[hit];
      const b = this.body();
      const penFloor = a.maxY - b.minY;
      const penCeil = b.maxY - a.minY;
      const rise = a.maxY - b.minY;
      const onto = delta <= 0 && this.overCenter(a) && rise <= CONTACT_TUNE.floorResolveMaxRise && rise >= -CONTACT_TUNE.floorResolveSlack;
      if (onto || (delta <= 0 && penFloor <= penCeil && this.overCenter(a))) {
        p.pos.y += Math.max(0, penFloor) + CONTACT_TUNE.separation;
        if (p.vel.y < 0) p.vel.y = 0;
        p.grounded = true;
        p.support = hit;
      } else if (penCeil < penFloor) {
        p.pos.y -= penCeil + CONTACT_TUNE.separation;
        if (p.vel.y > 0) p.vel.y = 0;
        p.grounded = false;
        p.support = -1;
      } else {
        break;
      }
    }
  }

  private moveAxis(axis: "x" | "z", delta: number) {
    if (delta === 0) return;
    const p = this.player;
    p.pos[axis] += delta;
    for (let n = 0; n < CONTACT_TUNE.resolveIterations; n++) {
      const feet = p.pos.y - TUNE.halfY;
      if (this.wallHit(feet) < 0) return;
      if (this.tryLedge()) return;
      const hit = this.wallHit(feet, axis, delta);
      if (hit < 0) return;
      const a = this.colliders[hit];
      if (axis === "x") {
        if (delta > 0) p.pos.x = a.minX - TUNE.halfX - CONTACT_TUNE.separation;
        else p.pos.x = a.maxX + TUNE.halfX + CONTACT_TUNE.separation;
        p.vel.x = 0;
        p.wallX = delta > 0 ? -1 : 1;
        p.wallZ = 0;
      } else {
        if (delta > 0) p.pos.z = a.minZ - TUNE.halfX - CONTACT_TUNE.separation;
        else p.pos.z = a.maxZ + TUNE.halfX + CONTACT_TUNE.separation;
        p.vel.z = 0;
        p.wallZ = delta > 0 ? -1 : 1;
        p.wallX = 0;
      }
      if (!p.grounded && this.wallReady) p.wallT = MOVEMENT_RULES.wallContactSeconds;
      this.contactWall = hit;
      if (this.tryAttach(hit)) return;
      if (p.action === "dive") {
        p.vel.y = Math.max(p.vel.y, MOVEMENT_RULES.diveBonkSpeed);
        p.action = "bonk";
        p.stun = MOVEMENT_RULES.diveBonkStun;
        p.grounded = false;
        this.shake = Math.max(this.shake, 0.08);
      }
    }
  }

  /** Solids that rise above the feet. Floors you are standing in do not count. */
  private wallHit(feet: number, axis?: "x" | "z", delta = 0) {
    const b = this.body();
    let first = -1;
    for (let i = 0; i < this.colliders.length; i++) {
      const a = this.colliders[i];
      if (a.maxY <= feet + CONTACT_TUNE.wallMinRise) continue;
      if (!overlap(b, a)) continue;
      if (!axis || !this.level.castle) return i;

      // Stepping off a wall can leave the feet inside its lip. Only a castle
      // face crossed this step can take priority over that earlier overlap.
      if (first < 0) first = i;
      const depth = axis === "x"
        ? (delta > 0 ? b.maxX - a.minX : a.maxX - b.minX)
        : (delta > 0 ? b.maxZ - a.minZ : a.maxZ - b.minZ);
      if (depth <= Math.abs(delta) + CONTACT_TUNE.separation) {
        return i < 17 ? first : i; // Keep the original courtyard's contact order.
      }
    }
    return first;
  }

  /** Pop onto a lip the feet can clear, instead of treating it as a wall. */
  private tryLedge() {
    const p = this.player;
    const feet = p.pos.y - TUNE.halfY;
    const maxRise = p.grounded || this.prevGrounded ? TUNE.step + CONTACT_TUNE.ledgeGroundSlack : CONTACT_TUNE.ledgeAirMaxRise;
    const b = this.body();
    let best = -1;
    let bestTop = -Infinity;
    for (let i = 0; i < this.colliders.length; i++) {
      const a = this.colliders[i];
      if (!overlap(b, a)) continue;
      const rise = a.maxY - feet;
      if (rise <= maxRise && rise > CONTACT_TUNE.ledgeMinRise && a.maxY > bestTop) {
        best = i;
        bestTop = a.maxY;
      }
    }
    if (best < 0) return false;
    const oldY = p.pos.y;
    const oldVy = p.vel.y;
    p.pos.y = bestTop + TUNE.halfY + CONTACT_TUNE.ledgeSeparation;
    p.vel.y = 0;
    if (this.wallHit(p.pos.y - TUNE.halfY) < 0) {
      p.grounded = true;
      p.support = best;
      return true;
    }
    p.pos.y = oldY;
    p.vel.y = oldVy;
    return false;
  }

  private snapGround() {
    const p = this.player;
    if (p.vel.y > CONTACT_TUNE.snapMaxRiseSpeed) return;
    const feet = p.pos.y - TUNE.halfY;
    const reach = p.grounded || this.prevGrounded ? CONTACT_TUNE.snapGroundReach : CONTACT_TUNE.snapAirReach;
    const lip = CONTACT_TUNE.snapLip;
    let best = -1;
    let bestY = -Infinity;
    for (let i = 0; i < this.colliders.length; i++) {
      const a = this.colliders[i];
      if (p.pos.x < a.minX - lip || p.pos.x > a.maxX + lip || p.pos.z < a.minZ - lip || p.pos.z > a.maxZ + lip) continue;
      if (a.maxY <= feet + CONTACT_TUNE.snapFeetSlack && feet - a.maxY <= reach && a.maxY > bestY) {
        bestY = a.maxY;
        best = i;
      }
    }
    if (best >= 0) {
      p.pos.y = bestY + TUNE.halfY;
      p.vel.y = 0;
      p.grounded = true;
      p.support = best;
    }
  }

  private touchActors() {
    const p = this.player;
    const body = this.body();
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const eb = enemyBody(e);
      if (!overlap(body, eb)) continue;
      const feet = p.pos.y - TUNE.halfY;
      const stomp = (p.vel.y < -0.4 && feet >= e.y - 0.05) || p.action === "pound" || p.action === "dive";
      if (stomp) {
        this.killEnemy(e, false);
        if (p.action !== "dive") {
          p.vel.y = 8.4;
          p.grounded = false;
          p.action = "jump";
          p.actionT = 0;
        }
      } else if (p.invuln <= 0) {
        const dx = p.pos.x - e.x;
        const dz = p.pos.z - e.z;
        const m = Math.hypot(dx, dz) || 1;
        this.damage(2, (dx / m) * 6, 7, (dz / m) * 6);
      }
    }
  }

  private killEnemy(e: LiveEnemy, aoe: boolean) {
    e.alive = false;
    e.deadT = 0;
    sfx.stomp();
    this.emit({ kind: "stomp", x: e.x, y: e.y, z: e.z });
    if (aoe) this.shake = Math.max(this.shake, 0.12);
  }

  private damage(n: number, kx: number, ky: number, kz: number) {
    const p = this.player;
    if (p.invuln > 0 || this.mode !== "play") return false;
    if (this.grip >= 0) {
      this.leaveAttached(true);
    }
    if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "damage");
    this.attempt({ kind: "damage" });
    p.health -= n;
    p.invuln = 1.3;
    p.vel.x = kx;
    p.vel.y = ky;
    p.vel.z = kz;
    p.stun = 0.32;
    p.action = "hurt";
    p.grounded = false;
    this.shake = Math.max(this.shake, 0.16);
    sfx.hurt();
    if (p.health <= 0) {
      p.health = 8;
      this.respawn();
      return true;
    }
    if (p.pos.y >= this.level.killY) this.announce(`Hit. Health ${p.health} of ${HEALTH_MAX}.`);
    return false;
  }

  private respawn() {
    if (this.longJump) this.longJump = cancelLongJumpAttempt(this.longJump, "respawn");
    this.attempt({ kind: "respawn" });
    this.wallPractice = { lastWall: -1, distinctCount: 0 };
    this.practiceCue = null;
    this.practiceCueT = 0;
    this.player.invuln = 1.4;
    const safe = [...this.checkpointTrail].reverse().find((point) =>
      spawnIsClear(point, TUNE.halfX, TUNE.halfY, this.colliders, this.enemies));
    this.placeAt(safe ?? this.level.spawn);
    this.meadowHint = null;
    this.queuedCue = null;
    for (const cue of this.level.cues ?? []) {
      if (cue.requiredSupportIndex !== undefined) this.shownCues.delete(cue.id);
    }
    this.recoveryPending = false;
    this.tipLesson = null;
    this.tipText = "";
    this.tipT = 0;
    // A failed climb can leave an expired or unrelated lesson on screen.
    // Teach the jump at the actual recovery point, even after a long detour.
    if (this.level.id === "meadow" && this.masteryQualified && !this.found.has("meadow-mastery")) {
      this.tipText = TIMBER_QUALIFIED;
      this.tipT = 6;
    } else if (safe?.stage) {
      this.showStage(safe.stage, safe.supportIndex);
    } else if (this.level.id === "crown") {
      this.showArrival();
    } else if (this.redsCrestPending && this.reds > 0) {
      this.tipText = `${this.reds}/${this.redNeed} red coins kept · Back at ${safe ? `checkpoint ${safe.rank}` : "the entrance"}.`;
      this.tipT = 5;
    } else if (safe && this.level.id === "meadow" && !this.found.has("meadow-summit")) {
      this.tipLesson = safe.id === "meadow-c1" ? "jump-hold" : "chain";
      this.tipT = 4.5;
    } else {
      this.tipText = safe ? `Back at checkpoint ${safe.rank}.` : "Back at the entrance.";
      this.tipT = 3;
    }
    // Don't repeat a checkpoint alert or read a rotating movement lesson.
    if (this.tipText) this.announce(`${this.tipText} Health ${this.player.health} of ${HEALTH_MAX}.`);
    sfx.recover();
  }

  private touchCoins() {
    const p = this.player;
    for (const c of this.coins) {
      if (c.got) continue;
      const dx = p.pos.x - c.x;
      const dy = p.pos.y - c.y;
      const dz = p.pos.z - c.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.72) {
        c.got = true;
        p.coins += 1;
        if (c.red) {
          this.reds += 1;
          if (this.redsCrestPending && this.reds < this.redNeed) this.announce(`${this.reds} of ${this.redNeed} red coins.`);
        }
        if (p.health < 8) p.health += 1;
        this.emit({ kind: "coin", x: c.x, y: c.y, z: c.z });
        if (c.red && this.reds >= this.redNeed && !this.redAnnounced) {
          this.redAnnounced = true;
          if (this.redsCrestPending) this.announce(`All ${this.redNeed} red coins collected. ${altarHint(this.v2 ? this.level.id : undefined)}`);
          sfx.ready();
        } else sfx.coin(c.red);
      } else if (d < 1.7 && d > 0.001) {
        const pull = ((1.7 - d) / 1.7) * 9;
        c.x += (dx / d) * pull * 0.016;
        c.y += (dy / d) * pull * 0.016;
        c.z += (dz / d) * pull * 0.016;
      }
    }
  }

  private touchStars() {
    const p = this.player;
    for (const s of this.stars) {
      if (s.got) continue;
      if (s.reds > 0 && this.reds < s.reds) continue;
      if (s.requiresMastery && (!this.qualifiedFor(s.id) || !p.grounded || p.support !== s.requiredSupportIndex)) continue;
      const d = Math.hypot(p.pos.x - s.x, p.pos.y - s.y, p.pos.z - s.z);
      if (d < 1.12) {
        if (s.id === this.context.campaign.finale &&
          (!p.grounded || p.support !== s.requiredSupportIndex || !this.gateFor("crown").open)) continue;
        s.got = true;
        this.crestFoundBefore = this.found.size;
        const previous = this.v2 ? this.progress().gates : null;
        this.found.add(s.id);
        if (previous) {
          // Remember the transition at contact. A later settings save or
          // reconciliation should not attribute other gates to this crest.
          const current = this.progress().gates;
          this.openedByCrest = levelFor(this.context, "keep").doors.filter(({ course }) =>
            !previous.get(course)?.open && current.get(course)?.open,
          ).map(door => door.label);
        }
        this.mode = "crest";
        this.runCamera.release();
        this.crestName = s.name;
        this.crestId = s.id;
        const priorWarning = this.saveWarning;
        this.persist(false);
        const warning = this.saveWarning && this.saveWarning !== priorWarning ? ` ${this.saveWarning}` : "";
        if (this.v2) {
          // The save completes asynchronously; applySave announces the result.
          const name = s.id === this.context.campaign.finale ? "Crown of Skykeep" : s.name;
          this.announce(`Crest earned: ${name}.${warning}`);
        } else {
          const saveState = this.durableFound.has(s.id) ? "Saved." : "Not saved yet.";
          this.announce(`Crest earned: ${s.name}. ${saveState}${warning}`);
        }
        this.shake = 0.2;
        sfx.star();
        this.emit({ kind: "star", x: s.x, y: s.y, z: s.z });
        this.pushHud(true);
        return true;
      }
    }
    return false;
  }

  private portalEligible() {
    const portal = this.level.returnPortal;
    const p = this.player;
    if (!portal || this.mode !== "play" || !p.grounded || p.support !== portal.supportIndex ||
      !this.found.has(portal.requiredCrest)) return false;
    const [x, y, z] = portal.anchor;
    return Math.hypot(p.pos.x - x, p.pos.z - z) < portal.radius && Math.abs(p.pos.y - y) < portal.verticalTol;
  }

  private findNearbyDoor() {
    this.near = null;
    const p = this.player;
    let best = 99;
    for (const d of this.level.doors) {
      const dist = Math.hypot(p.pos.x - d.x, p.pos.z - d.z);
      if (dist < 1.85 && Math.abs(p.pos.y - (d.y + 0.4)) < 2.2 && dist < best) {
        best = dist;
        this.near = d;
      }
    }
  }

  private touchCues() {
    if (this.meadowHint === "ring" || this.meadowHint === "on-ring") {
      const p = this.player;
      if (this.portalEligible()) this.meadowHint = "on-ring";
      else if (this.meadowHint === "on-ring" || this.tipT === 0 ||
        (p.grounded && p.support !== this.level.returnPortal?.supportIndex)) {
        if (this.level.id === "meadow") this.suggestMeadow();
        else {
          this.meadowHint = null;
          this.tipT = 0;
        }
      }
    }
    if (this.queuedCue && this.tipT === 0) {
      this.showCue(this.queuedCue);
      this.queuedCue = null;
      return;
    }
    if (this.recoveryPending && this.tipT === 0 && !this.practiceCue) {
      this.showRecovery();
      return;
    }
    const p = this.player;
    for (const c of this.level.cues ?? []) {
      if (c.lesson === "timber-trail") continue; // Repeats by support in playTip.
      if (this.shownCues.has(c.id)) continue;
      if (c.requiredSupportIndex !== undefined && (!p.grounded || p.support !== c.requiredSupportIndex)) continue;
      if (Math.hypot(p.pos.x - c.x, p.pos.z - c.z) > c.r) continue;
      if ((c.id === "meadow-long" || c.id === "meadow-back") &&
        (!this.redsCrestPending || this.reds >= this.redNeed)) continue;
      this.shownCues.add(c.id);
      if (this.tipLesson === "move-look" && this.tipT > 0) {
        this.queuedCue ??= c;
      } else {
        // An action lesson takes the lane now; an interrupted recovery lesson returns after it.
        if (this.tipLesson === "recovery" && this.tipT > 0) this.recoveryPending = true;
        this.showCue(c);
      }
      return;
    }
  }

  private showRecovery() {
    this.meadowHint = null;
    this.recoveryPending = false;
    this.tipLesson = "recovery";
    this.tipText = "";
    this.tipT = 7;
  }

  private showCue(cue: Cue) {
    this.meadowHint = null;
    this.tipText = cue.text ?? "";
    this.tipLesson = cue.lesson ?? null;
    this.tipT = 4.5;
  }

  private showPractice(text: string) {
    this.practiceCue = text;
    this.practiceCueT = 3;
    sfx.ready();
  }

  private showStage(stage: NonNullable<CheckpointDef["stage"]>, support: number) {
    const portal = this.level.returnPortal;
    this.tipText = portal?.supportIndex === support && this.found.has(portal.requiredCrest)
      ? "The ring under the gem leads to Skykeep." : stage.tip;
    this.tipT = 5;
    this.tipLesson = null;
    this.recoveryPending = false;
    this.queuedCue = null;
  }

  private touchCheckpoints() {
    const p = this.player;
    if (this.level.checkpoints.length === 0) return;
    const { activated } = evaluateCheckpoint({
      mode: this.mode, grounded: p.grounded, support: p.support, pos: p.pos,
      halfX: TUNE.halfX, halfY: TUNE.halfY, currentRank: this.checkpointRank,
      checkpoints: this.level.checkpoints, colliders: this.colliders, enemies: this.enemies,
    });
    if (!activated) return;
    this.checkpoint = activated;
    this.checkpointRank = activated.rank;
    this.checkpointTrail.push(activated);
    this.showPractice(CHECKPOINT_REACHED);
    this.announce(CHECKPOINT_REACHED);
    if (activated.stage) this.showStage(activated.stage, activated.supportIndex);
    else if (this.checkpointTrail.length === 1) this.recoveryPending = true;
  }

  private moveLesson(): LessonId | null {
    if (!this.moves) return null;
    const p = this.player;
    if (this.moves.ledgeGrab && p.action === "ledge" && this.moveLessons.hang <= 3) return "ledge-hang";
    if (!this.moves.climb) return null;
    if (p.grounded && this.solids[p.support]?.climb?.length && this.moveLessons.lower <= 3) return "climb-down";
    if (this.moveLessons.climb > 3) return null;
    if (p.action === "climb" || p.action === "lower") return "wall-climb";
    if (!p.grounded) return null;
    const feet = p.pos.y - BODY.halfY;
    for (const [index, solid] of this.solids.entries()) {
      if (!solid.climb || solid.move) continue;
      const box = this.colliders[index];
      if (feet < box.minY || feet > box.maxY) continue;
      for (const face of solid.climb) {
        const { nx, nz } = normalOf(face);
        const distance = nx > 0 ? p.pos.x - box.maxX : nx < 0 ? box.minX - p.pos.x :
          nz > 0 ? p.pos.z - box.maxZ : box.minZ - p.pos.z;
        const along = nx !== 0 ? p.pos.z : p.pos.x;
        const span = faceSpan(box, nx, nz, BODY);
        if (distance >= 0 && distance <= 1.6 && along >= span.min && along <= span.max) return "wall-climb";
      }
    }
    return null;
  }

  private playTip(guide: number | null) {
    const { player, level, tipLesson, promptDevice } = this;
    const move = this.moveLesson();
    if (move) return lessonText(move, promptDevice);
    if (isAttached(player.action)) return null;
    if (level.id === "keep" && !this.found.has("keep-lookout")) {
      const step = lookoutLesson(player.grounded ? player.support : this.coyoteSupport, player.pos, this.camYaw, promptDevice);
      if (step) return player.grounded ? step : null;
    }
    if (level.id === "meadow" && player.grounded && !this.found.has("meadow-mastery")) {
      const timber = timberLesson(player.support, this.masteryQualified, this.camYaw, promptDevice);
      if (timber) return timber;
    }
    if (this.meadowHint === "ring" && this.tipT > 0) return this.tipText;
    // A fast crossing can trigger the jump lesson on the terrace below the
    // red trail. Keep the final pickup and the return instruction in sync.
    const altarReady = this.reds >= this.redNeed && this.redsCrestPending;
    if (player.grounded && player.support >= 7 && player.support <= 14 && this.lastMeadowRed) {
      return `${this.reds}/${this.redNeed} reds · ${redsHint(this)}`;
    }
    // An ordinary jump can reach a mastery deck. Explain how to retry there,
    // even after the one-shot lesson has expired or the player climbed backwards.
    if (player.grounded) {
      for (const { crestId, steps } of this.attemptRules) {
        if (this.found.has(crestId) || this.attempts.get(crestId)?.next !== 0) continue;
        if (steps.some((step) => step.kind !== "launch" && step.support === player.support)) {
          const retry = masteryRetry(crestId);
          if (retry) return retry;
        }
      }
    }
    if (this.tipT > 0 && tipLesson && tipLesson !== "recovery" && !((level.id === "meadow" || this.v2) && altarReady)) {
      return lessonText(tipLesson, promptDevice);
    }
    if (altarReady) return `${this.reds}/${this.redNeed} reds · ${altarHint(this.v2 ? level.id : undefined)}`;
    if (level.id === "meadow" && player.grounded && player.support === 0 && this.redsCrestPending) {
      const altar = this.stars.find((s) => s.reds > 0);
      if (altar && Math.hypot(player.pos.x - altar.x, player.pos.z - altar.z) < 1.6) {
        return `Red coin altar · Bring all ${altar.reds} here, then jump.`;
      }
    }
    if (this.tipT <= 0) return null;
    if (this.meadowHint === "objective") {
      // Let the scenery lead while exploring the side path. After earning
      // its crest, the suggestion for the next route can appear immediately.
      const surface = player.grounded ? player.support : this.coyoteSupport;
      if (!this.found.has("meadow-secret") && onFlowerPath(surface, player.pos)) return null;
      return nextMeadowObjective(this.found, this, surface === level.returnPortal?.supportIndex)?.text;
    }
    if (tipLesson) return tipLesson === "recovery" ? lessonText(tipLesson, promptDevice) : null;
    return routeTip(this.tipText, guide, player.pos, this.camYaw);
  }

  private pushHud(force: boolean) {
    const hud = useHud.getState();
    const portal = this.portalEligible();
    const gate = !portal && this.near ? this.gateFor(this.near.course) : null;
    const locked = gate?.open === false;
    const prompt = portal ? "Return to Skykeep" : this.near
      ? locked
        ? `Need ${gateRequirement(this.context.campaign, gate)}`
        : `Enter ${this.near.label}`
      : null;
    // Keep both halves of a gate tablet legible on a narrow approach.
    const gateDetail = portal || !this.near ? null : locked ? this.near.label
      : gate && this.context.stage === "integrated" ? gateCopy(this.context.campaign, gate).detail
      : gate?.legacy ? "Previously unlocked" : this.near.need === 0 ? "No crests needed"
      : `Opens at ${this.near.need} ${this.near.need === 1 ? "crest" : "crests"}`;
    const guide = this.level.id === "keep" && this.mode === "play" && !this.pendingConfirm &&
      (!this.near || locked) && !this.found.has("meadow-summit")
      ? meadowBearing(this.player.pos, this.camYaw) : null;
    const tip = this.mode === "play" ? this.playTip(guide) : null;
    const progress = this.v2 ? this.progress() : null;
    const found = progress?.found ?? [...this.found];
    const durableFound = progress?.durableFound ?? [...this.durableFound];
    const next = {
      review: progress ? { context: this.context, legacy: this.legacy, gates: progress.gates, opened: this.openedByCrest } : undefined,
      ready: true,
      mode: this.mode,
      courseId: this.level.id,
      course: this.level.name,
      subtitle: this.checkpoint.stage?.name ?? this.level.subtitle,
      health: this.player.health,
      grounded: this.player.grounded,
      action: this.player.action,
      coins: this.player.coins,
      stars: found.length,
      found,
      durableFound,
      prefs: this.prefs,
      cameraMode: this.cameraMode,
      prefsWarning: this.prefsWarning,
      pendingConfirm: this.pendingConfirm,
      practiceCue: this.practiceCue,
      checkpointRank: this.checkpointRank,
      meadowBearing: guide,
      masteryQualified: this.masteryQualified,
      reds: this.reds,
      redNeed: this.redNeed,
      lastMeadowRed: this.lastMeadowRed,
      redsRelevant: this.redsCrestPending,
      prompt,
      gateDetail,
      promptLocked: locked,
      promptDevice: this.promptDevice,
      crest: this.crestName,
      crestId: this.crestId,
      crestFoundBefore: this.crestFoundBefore,
      announcement: this.announcement,
      systemReducedMotion: this.systemReducedMotion,
      banner: this.bannerT > 0 ? this.level.name : null,
      tip: tip || null,
      muted: this.muted,
      error: hud.error,
      saveWarning: this.saveWarning,
    };
    if (
      !force &&
      hud.review?.gates === next.review?.gates &&
      hud.mode === next.mode &&
      hud.health === next.health &&
      hud.grounded === next.grounded &&
      hud.action === next.action &&
      hud.coins === next.coins &&
      hud.stars === next.stars &&
      hud.reds === next.reds &&
      hud.redsRelevant === next.redsRelevant &&
      hud.prompt === next.prompt &&
      hud.gateDetail === next.gateDetail &&
      hud.promptDevice === next.promptDevice &&
      hud.banner === next.banner &&
      hud.tip === next.tip &&
      hud.crest === next.crest &&
      hud.crestId === next.crestId &&
      hud.announcement === next.announcement &&
      hud.courseId === next.courseId &&
      hud.muted === next.muted &&
      hud.saveWarning === next.saveWarning &&
      hud.durableFound.length === next.durableFound.length &&
      hud.prefs === next.prefs &&
      hud.cameraMode === next.cameraMode &&
      hud.prefsWarning === next.prefsWarning &&
      hud.pendingConfirm === next.pendingConfirm &&
      hud.practiceCue === next.practiceCue &&
      hud.checkpointRank === next.checkpointRank &&
      hud.meadowBearing === next.meadowBearing &&
      hud.masteryQualified === next.masteryQualified &&
      hud.lastMeadowRed === next.lastMeadowRed &&
      hud.found.length === next.found.length
    ) {
      return;
    }
    useHud.setState(next);
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export const HEALTH_MAX = 8;
export { STAR_MAX, isMuted };
