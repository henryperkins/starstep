import type { M2_CREST_MANIFEST } from "@/game/catalog";
import { m2Context } from "@/game/content/m2-context";
import { ALL_STARS, COURSE_ORDER, LEVELS, type CourseId } from "@/game/levels";
import {
  HEDGE_HINT, MEADOW_HINTS, nextMeadowObjective, redsHint as meadowRedsHint, TIMBER_QUALIFIED, type MeadowRun,
} from "@/game/objectives";
import { levelFor } from "@/game/progression";

type Category = "Main route" | "Exploration" | "Collection" | "Movement lesson" | "Mastery";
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
const presentation = new Map<string, Presentation>(Object.entries(CREST_PRESENTATION));

export const STATUS_LABEL = {
  "not-earned": "Not earned",
  pending: "Earned this session - not saved",
  saved: "Saved",
} as const;

export function buildJournal(h: MeadowRun & {
  courseId: CourseId; found: readonly string[]; durableFound: readonly string[];
}) {
  const found = new Set(h.found);
  const suggested = h.courseId === "meadow" ? nextMeadowObjective(found, h)?.id : undefined;
  const courses = [h.courseId, ...COURSE_ORDER.filter((id) => id !== h.courseId)];
  return courses.map((courseId) => {
    const active = courseId === h.courseId;
    const need = LEVELS.keep.doors.find((door) => door.course === courseId)?.need ?? 0;
    return {
      // The M2 journal names only signed courses; D17 derives it from the running campaign.
      courseId, active, need, locked: found.size < need, name: levelFor(m2Context, courseId).name,
      rows: ALL_STARS.filter((s) => s.courseId === courseId).map(({ id, name }) => {
        const details = presentation.get(id);
        if (!details) throw new Error(`Missing journal presentation for ${id}`);
        const status: keyof typeof STATUS_LABEL = h.durableFound.includes(id) ? "saved" : found.has(id) ? "pending" : "not-earned";
        let hint = details.hint;
        if (id === "meadow-secret" && id === suggested) hint = HEDGE_HINT;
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
