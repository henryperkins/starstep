import { bindingLabel, type InputDevice } from "@/game/input";
import { CHECKPOINT_REACHED } from "@/game/lessons";
import { LEVELS, STAR_MAX } from "@/game/levels";

export function titleAction(h: { ready: boolean; durableFound: readonly string[]; saveWarning: string | null }) {
  if (!h.ready) return { label: "Start", detail: null, disabled: true } as const;
  if (h.saveWarning) return { label: "Play this session", detail: null, disabled: false } as const;
  const saved = new Set(h.durableFound).size;
  return saved
    ? { label: "Continue", detail: `${saved} of ${STAR_MAX} crests saved`, disabled: false } as const
    : { label: "Start", detail: null, disabled: false } as const;
}

export function crestTally(found: readonly string[], durableFound: readonly string[]) {
  return {
    text: `${new Set(found).size}/${STAR_MAX}`,
    unsaved: found.some((id) => !durableFound.includes(id)) ? "Not saved yet" : null,
  };
}

export function redTracker(h: { redsRelevant: boolean; reds: number; redNeed: number }) {
  return h.redsRelevant ? `${h.reds}/${h.redNeed}` : null;
}

export function contextCue(h: {
  prompt: string | null; promptLocked: boolean; promptDevice: InputDevice;
  practiceCue: string | null; tip: string | null;
}) {
  if (h.prompt) return { text: h.prompt, glyph: h.promptLocked ? null : bindingLabel("interact", h.promptDevice) };
  // The flag in the course header confirms the checkpoint. Keep the next jump readable.
  const text = h.practiceCue === CHECKPOINT_REACHED ? h.tip : h.practiceCue ?? h.tip;
  return text ? { text, glyph: null } : null;
}

export function runLossLines(h: {
  reds: number; redNeed: number; redsRelevant: boolean; masteryQualified: boolean; masteryPending: boolean;
  checkpointRank?: number; coins?: number;
}) {
  const lines: string[] = [];
  if (h.redsRelevant && h.reds > 0) lines.push(`You will lose ${h.reds} of ${h.redNeed} red coins collected this run.`);
  if (h.masteryQualified && h.masteryPending) lines.push("You will lose your Timber Trail qualification for this run.");
  if (h.checkpointRank && h.coins) lines.push(`Your coin total and checkpoint ${h.checkpointRank} will reset.`);
  else if (h.checkpointRank) lines.push(`Checkpoint ${h.checkpointRank} will reset.`);
  else if (h.coins && h.coins > h.reds) lines.push("Your coin total will reset.");
  return lines;
}

export function crestCard(h: {
  crestId: string | null; crestFoundBefore: number; found: readonly string[]; durableFound: readonly string[];
}) {
  const count = new Set(h.found).size;
  return {
    countText: `${count} of ${STAR_MAX} crests`,
    saved: h.crestId !== null && h.durableFound.includes(h.crestId),
    opened: h.crestId ? LEVELS.keep.doors
      .filter(({ need }) => h.crestFoundBefore < need && need <= count)
      .map(({ label }) => label) : [],
  };
}
