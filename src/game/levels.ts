import { buildIntegratedContext } from "@/game/content/integrated";
import type { CourseId, Level } from "@/game/geometry";

export * from "@/game/geometry";

// Static catalogue for scenery and tooling. Each game session owns fresh bindings.
export const integratedContext = buildIntegratedContext();
export const LEVELS = integratedContext.levels as Readonly<Record<CourseId, Level>>;
export const COURSE_ORDER = integratedContext.boundOrder;
export const ALL_STARS = integratedContext.campaign.objectives.map(({ id, name, course }) => ({
  id, name, course: LEVELS[course].name, courseId: course,
}));
export const STAR_MAX = ALL_STARS.length;
