import { LEVELS } from "@/game/levels";

export type MeadowRun = {
  reds: number;
  redNeed: number;
  lastMeadowRed?: string | null;
  masteryQualified?: boolean;
};

export const MEADOW_HINTS = {
  "meadow-summit": "Climb the terraces to the summit crest.",
  "meadow-reds": "Start on the wooden steps left of the entrance.",
  "meadow-mastery": "Climb the wooden steps right of the entrance.",
  "meadow-secret": "Look beyond the main route",
};
type MeadowId = keyof typeof MEADOW_HINTS;

export const ALTAR_READY = "Jump at the altar by the entrance.";
export function altarHint(course?: string) {
  if (course === "clouds") return "Jump at the red altar on the wide island by checkpoint 2.";
  if (course === "ember") return "Jump at the red altar left of checkpoint 2.";
  return ALTAR_READY;
}
export function masteryRetry(crest: string) {
  if (crest === "clouds-mastery") return "Try again from the wide runway. Long jump from both stripes in a row.";
  if (crest === "ember-mastery") return "Return to the stripe. Long jump, then kick off the left wall and the right.";
  return null;
}
export const TIMBER_QUALIFIED = "Qualified this run. Return to the marked deck for the crest.";
export const HEDGE_HINT = "Look for wildflowers off the main path.";

export function redsHint({ reds, redNeed, lastMeadowRed }: MeadowRun) {
  if (reds >= redNeed) return ALTAR_READY;
  if (reds === redNeed - 1 && lastMeadowRed) {
    if (lastMeadowRed === "mr1" || lastMeadowRed === "mr2") return "Check the first wooden steps left of the entrance.";
    return lastMeadowRed === "mr8" ? "Look on the lone platform right of the terraces." : "Check the high wooden trail.";
  }
  return reds ? "Follow the red coins across the high wooden platforms." : MEADOW_HINTS["meadow-reds"];
}

// The first flowers grow on the entrance lawn before the raised side path.
export function onFlowerPath(support: number, pos: { x: number; z: number }) {
  const verge = LEVELS.meadow.solids[4];
  return (support >= 4 && support <= 6) ||
    (support === 0 && pos.x >= verge.min[0] && pos.x <= verge.max[0] && pos.z <= 14);
}

// The journal and playfield describe the same run. A pending save still
// counts as earned here, so a retry cannot send Pip back for a second crest.
export function nextMeadowObjective(found: ReadonlySet<string>, run: MeadowRun, atSummit = false) {
  let id: MeadowId;
  if (run.reds >= run.redNeed && !found.has("meadow-reds")) id = "meadow-reds";
  else if (run.masteryQualified && !found.has("meadow-mastery")) id = "meadow-mastery";
  else if (!found.has("meadow-summit")) id = "meadow-summit";
  else if (!found.has("meadow-reds")) id = "meadow-reds";
  else if (!found.has("meadow-mastery")) id = "meadow-mastery";
  else if (!found.has("meadow-secret")) id = "meadow-secret";
  else return null;

  const hint = id === "meadow-reds" && atSummit && run.reds === 0
    ? "Head downhill to the wooden steps left of the entrance."
    : id === "meadow-reds" ? redsHint(run)
    : id === "meadow-secret" ? HEDGE_HINT
    : id === "meadow-mastery" && run.masteryQualified ? TIMBER_QUALIFIED
    : MEADOW_HINTS[id];
  const name = LEVELS.meadow.stars.find((star) => star.id === id)?.name;
  // Preserve the first climb and don't reveal the secret's name in play.
  const text = id === "meadow-summit" || id === "meadow-secret" ? hint : `${name} · ${hint}`;
  return { id, text };
}
