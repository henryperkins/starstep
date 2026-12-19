import { hasRunProgress } from "@/game/course-rules";
import { isAttached } from "@/game/climb";
import { bindingLabel, type InputDevice } from "@/game/input";
import { CHECKPOINT_REACHED } from "@/game/lessons";
import { LEVELS, STAR_MAX } from "@/game/levels";
import { gateState, levelFor } from "@/game/progression";
import type { Hud } from "@/game/store";

export type ArtFallbackCourse = "clouds" | "ember";
export type ArtStatus = "loading" | "illustrated" | "fallback" | null;
export const ART_FALLBACK_TEXT = "Illustration unavailable. Playing the graybox.";

export function nextArtFallback(
  current: Hud["artFallback"],
  course: ArtFallbackCourse,
  status: ArtStatus,
): Hud["artFallback"] {
  if (status === "fallback") return { course, text: ART_FALLBACK_TEXT };
  return current?.course === course ? null : current;
}

export function crestTotal(h: Pick<Hud, "review">) {
  return h.review?.context.campaign.objectives.length ?? STAR_MAX;
}

export function titleAction(h: Pick<Hud, "review"> & { ready: boolean; durableFound: readonly string[]; saveWarning: string | null }) {
  if (!h.ready) return { label: "Start", detail: null, disabled: true } as const;
  if (h.saveWarning) return { label: "Play this session", detail: null, disabled: false } as const;
  const saved = new Set(h.durableFound).size;
  return saved
    ? { label: "Continue", detail: `${saved} of ${crestTotal(h)} crests saved`, disabled: false } as const
    : { label: "Start", detail: null, disabled: false } as const;
}

export function crestTally(found: readonly string[], durableFound: readonly string[], total = STAR_MAX) {
  return {
    text: `${new Set(found).size}/${total}`,
    unsaved: found.some((id) => !durableFound.includes(id)) ? "Not saved yet" : null,
  };
}

export function redTracker(h: { redsRelevant: boolean; reds: number; redNeed: number }) {
  return h.redsRelevant ? `${h.reds}/${h.redNeed}` : null;
}

export function cueVisible(h: Pick<Hud, "grounded" | "prompt" | "action" | "tip">) {
  return h.grounded || Boolean(h.prompt) || (Boolean(h.tip) && isAttached(h.action));
}

export function contextCue(h: {
  prompt: string | null; promptLocked: boolean; promptDevice: InputDevice;
  practiceCue: string | null; tip: string | null; action?: Hud["action"];
}) {
  if (h.prompt) return { text: h.prompt, glyph: h.promptLocked ? null : bindingLabel("interact", h.promptDevice) };
  if (h.action && isAttached(h.action)) return h.tip ? { text: h.tip, glyph: null } : null;
  // The flag in the course header confirms the checkpoint. Keep the next jump readable.
  const text = h.practiceCue === CHECKPOINT_REACHED ? h.tip : h.practiceCue ?? h.tip;
  return text ? { text, glyph: null } : null;
}

export function runLossLines(h: {
  reds: number; redNeed: number; redsRelevant: boolean; masteryQualified: boolean; masteryPending: boolean;
  checkpointRank?: number; coins?: number; masteryName?: string;
}) {
  const lines: string[] = [];
  if (h.redsRelevant && h.reds > 0) lines.push(`You will lose ${h.reds} of ${h.redNeed} red coins collected this run.`);
  if (h.masteryQualified && h.masteryPending) lines.push(`You will lose your ${h.masteryName ?? "Timber Trail"} qualification for this run.`);
  if (h.checkpointRank && h.coins) lines.push(`Your coin total and checkpoint ${h.checkpointRank} will reset.`);
  else if (h.checkpointRank) lines.push(`Checkpoint ${h.checkpointRank} will reset.`);
  else if (h.coins && h.coins > h.reds) lines.push("Your coin total will reset.");
  return lines;
}

export function runLossSummary(h: Hud) {
  const mastery = h.review?.context.campaign.objectives.find((o) => o.course === h.courseId && o.kind === "mastery");
  const masteryPending = mastery ? !h.found.includes(mastery.id) : h.courseId === "meadow" && !h.found.includes("meadow-mastery");
  const unfinished = hasRunProgress({
    reds: h.reds, redsCrestPending: h.redsRelevant,
    masteryQualified: h.masteryQualified, masteryCrestPending: masteryPending,
  });
  return { unfinished, losses: runLossLines({ ...h, masteryPending, masteryName: mastery?.name }) };
}

export function graphicsReloadRisk(h: Hud) {
  if (h.errorKind === "boot") return { warning: null, unsaved: 0, needsConfirmation: false, losses: [] };
  const unsaved = h.found.filter((id) => !h.durableFound.includes(id)).length;
  const warning = h.saveWarning ?? (unsaved ? "Progress not saved." : null);
  // Checkpoints and ordinary coins add detail only when an objective is at risk.
  const { unfinished, losses } = runLossSummary(h);
  return { warning, unsaved, needsConfirmation: unfinished || Boolean(warning), losses: unfinished ? losses : [] };
}

export function crestCard(h: Pick<Hud, "review"> & {
  crestId: string | null; crestFoundBefore: number; found: readonly string[]; durableFound: readonly string[];
}) {
  const count = new Set(h.found).size;
  const { review } = h;
  const opened = () => {
    if (!h.crestId) return [];
    if (!review) return LEVELS.keep.doors.filter(({ need }) => h.crestFoundBefore < need && need <= count).map(({ label }) => label);
    const { context, legacy } = review;
    const before = new Set(h.found.filter((id) => id !== h.crestId));
    const after = new Set(h.found);
    return levelFor(context, "keep").doors.filter(({ course }) =>
      !gateState(context.campaign, course, before, legacy).open && gateState(context.campaign, course, after, legacy).open,
    ).map(({ label }) => label);
  };
  return {
    countText: `${count} of ${crestTotal(h)} crests`,
    saved: h.crestId !== null && h.durableFound.includes(h.crestId),
    opened: opened(),
  };
}
