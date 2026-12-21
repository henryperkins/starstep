import type { M2_CREST_MANIFEST } from "@/game/catalog";
import { m2Context } from "@/game/content/m2-context";
import type { CourseId } from "@/game/levels";
import {
  altarHint, HEDGE_HINT, MEADOW_HINTS, nextMeadowObjective, redsHint as meadowRedsHint, TIMBER_QUALIFIED, type MeadowRun,
} from "@/game/objectives";
import { gateRequirement, gateState, levelFor, nextCampaignGoal, NO_LEGACY_ACCESS } from "@/game/progression";
import type { Hud } from "@/game/store";

type Category = "Main route" | "Exploration" | "Collection" | "Movement lesson" | "Mastery" | "Finale";
type Presentation = { category: Category; hint: string };
const discoveryHint = "Look beyond the main route";
const redsHint = "Collect all eight red coins, then visit the altar.";

export const CREST_PRESENTATION = {
  "keep-roof": { category: "Main route", hint: "Climb above the courtyard gate." },
  "keep-courtyard": { category: "Exploration", hint: discoveryHint },
  "keep-lookout": { category: "Movement lesson", hint: "Climb the stone steps on the courtyard's east side." },
  "meadow-summit": { category: "Main route", hint: MEADOW_HINTS["meadow-summit"] },
  "meadow-secret": { category: "Exploration", hint: MEADOW_HINTS["meadow-secret"] },
  "meadow-reds": { category: "Collection", hint: MEADOW_HINTS["meadow-reds"] },
  "meadow-mastery": { category: "Mastery", hint: MEADOW_HINTS["meadow-mastery"] },
  "clouds-far": { category: "Main route", hint: "Cross to the last isle." },
  "clouds-reds": { category: "Collection", hint: redsHint },
  "ember-vault": { category: "Main route", hint: "Climb to the vault." },
  "ember-reds": { category: "Collection", hint: redsHint },
} satisfies Record<(typeof M2_CREST_MANIFEST)[number], Presentation>;
const presentation = new Map<string, Presentation>(Object.entries({
  ...CREST_PRESENTATION,
  "clouds-secret": { category: "Exploration", hint: "Climb the high islands left of the shuttle." },
  "clouds-mastery": { category: "Mastery", hint: "Long jump twice along the striped islands right of the shuttle." },
  "ember-secret": { category: "Exploration", hint: "Follow the red trail left from the first checkpoint. Look behind the brick wall." },
  "ember-mastery": { category: "Mastery", hint: "Long jump from the east stripe. Kick off the left chimney, then the right. Land on the left." },
  "crown-finale": { category: "Finale", hint: "Enter the east tower. Chain three jumps, ride the moving decks and kick up the shaft to the beacon." },
} satisfies Record<string, Presentation>));

export const STATUS_LABEL = {
  "not-earned": "Not earned",
  pending: "Earned this session - not saved",
  saved: "Saved",
} as const;

export function buildJournal(h: MeadowRun & Pick<Hud, "review"> & {
  courseId: CourseId; found: readonly string[]; durableFound: readonly string[];
}) {
  const found = new Set(h.found);
  const context = h.review?.context ?? m2Context;
  const integrated = h.review && context.stage === "integrated" ? h.review : null;
  const suggested = integrated ? nextCampaignGoal(context.campaign, integrated.gates, found)?.id
    : h.courseId === "meadow" ? nextMeadowObjective(found, h)?.id : undefined;
  const courses = integrated ? context.boundOrder : [h.courseId, ...context.boundOrder.filter((id) => id !== h.courseId)];
  return courses.map((courseId) => {
    const active = courseId === h.courseId;
    const level = levelFor(context, courseId);
    const gate = courseId === "keep" ? null : h.review
      ? h.review.gates.get(courseId)
      : gateState(context.campaign, courseId, found, NO_LEGACY_ACCESS);
    return {
      courseId, active, need: gate?.requiredCount ?? 0, locked: gate?.open === false, name: level.name,
      legacy: gate?.legacy ?? false,
      requirement: gate && !gate.open ? gateRequirement(context.campaign, gate) : null,
      rows: level.stars.map(({ id, name }) => {
        const details = presentation.get(id);
        if (!details) throw new Error(`Missing journal presentation for ${id}`);
        const status: keyof typeof STATUS_LABEL = h.durableFound.includes(id) ? "saved" : found.has(id) ? "pending" : "not-earned";
        let hint = details.hint;
        if (integrated && id === "keep-courtyard") hint = "Search the lawn to the left of the fountain, near the entrance.";
        if (integrated && id === "keep-roof") hint = "Climb the crates left of the leaf gate. Jump onto the stone ledge.";
        if (h.review && id === "clouds-reds") {
          hint = active && h.reds >= h.redNeed ? altarHint(courseId) : "Follow both red trails back to the wide island.";
        }
        if (h.review && id === "ember-reds") {
          hint = active && h.reds >= h.redNeed ? altarHint(courseId) : "Follow the red trail from checkpoint 1 to the altar left of checkpoint 2.";
        }
        if (h.review && id === "ember-vault") hint = "Alternate kicks in the tall shaft past checkpoint 2. Both ledges lead to the Vault.";
        if (id === "meadow-secret" && (integrated || id === suggested)) hint = HEDGE_HINT;
        if (id === "meadow-reds") {
          hint = active ? meadowRedsHint(h) : hint;
          if (!active || h.reds < h.redNeed) hint += " Bring all eight red coins to the altar by the entrance.";
        }
        if (id === "meadow-mastery") {
          hint = active && h.masteryQualified ? TIMBER_QUALIFIED
            : `${hint} Long jump from the launch stripe to the marked deck.`;
        }
        return {
          id, name, status, category: details.category, suggested: id === suggested,
          hint: status === "not-earned" ? hint : null,
          runReds: active && status === "not-earned" && details.category === "Collection"
            ? `${h.reds}/${h.redNeed} this run` : null,
        };
      }),
    };
  });
}
