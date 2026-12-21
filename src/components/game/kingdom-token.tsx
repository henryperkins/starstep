import type { CourseId } from "@/game/levels";
import atlas from "@/game/art/assets/kingdom-journal.webp?url";

// Five individually sculpted emblems. Follow the course, even on a
// filtered page. The enclosing course button or caption supplies its name.
const cell: Record<CourseId, number> = { keep: 0, meadow: 1, clouds: 2, ember: 3, crown: 4 };

export function KingdomToken({ course, className }: { course: CourseId; className: string }) {
  return (
    <span className={className} data-landmark={course} aria-hidden
      style={{ backgroundImage: `url("${atlas}")`, backgroundPosition: `${cell[course] * 25}% center` }} />
  );
}
