import { useLayoutEffect, useRef, useState } from "react";
import { Check, CircleDashed, Compass, LockKeyhole, Star } from "lucide-react";
import { CrestGlyph } from "./insignia";
import { KingdomToken } from "./kingdom-token";
import { useTreatment } from "@/game/production";
import { useChange } from "@/game/comparison";
import { pendingCrestName, pendingCrests } from "@/game/hud-model";
import { buildJournal } from "@/game/journal";
import type { CourseId } from "@/game/levels";
import type { Hud } from "@/game/store";
import atlas from "@/game/art/assets/course-journal.webp?url";
import "./campaign-journal.css";

const labels: Record<CourseId, string> = {
  keep: "Keep", meadow: "Meadow", clouds: "Isles", ember: "Ember", crown: "Crown",
};

type Page = CourseId | "remaining";
type Course = ReturnType<typeof buildJournal>[number];

function CrestLine({ row, from, pendingLabel, guided }: {
  row: Course["rows"][number]; from?: string; pendingLabel?: string; guided: boolean;
}) {
  const saved = row.status === "saved", pending = row.status === "pending";
  const named = useChange("save");
  const next = guided && row.suggested && !pending && !saved;
  const Mark = saved ? Check : pending ? CircleDashed : next ? Compass : Star;
  const state = saved ? "Saved" : pending ? pendingLabel ?? "Not saved yet" : from ?? row.category;
  return (
    <li className="journal-crest" data-crest-id={row.id} data-status={row.status} data-next={next || undefined}>
      <span className="journal-stamp"><Mark aria-hidden size={17} strokeWidth={saved ? 3 : 2} /></span>
      <div>
        <div className="journal-row-title">
          <strong>{named && pending ? pendingCrestName(row) : row.name}</strong>
          <small>{next ? "Try next · " : pending && guided ? "Earned · " : ""}{state}</small>
        </div>
        {row.hint && <p>{row.hint}</p>}
        {row.runReds && <p className="journal-reds">{row.runReds}</p>}
      </div>
    </li>
  );
}

/** Stable map order keeps the same landmark under the same thumb in all five areas. */
export function CampaignJournal({ hud }: { hud: Hud }) {
  const printed = useTreatment("book");
  const guide = useTreatment("fieldGuide");
  const courses = buildJournal(hud);
  const pendingLabel = useChange("save") ? pendingCrests(hud)?.label : undefined;
  const campaign = hud.review!.context.campaign;
  const won = !!campaign.finale && hud.durableFound.includes(campaign.finale);
  const pending = hud.found.filter(id => !hud.durableFound.includes(id)).length;
  const remaining = courses.flatMap(course => course.rows
    .filter(row => row.status === "not-earned").map(row => ({ course, row })));
  const [page, setPage] = useState<Page>(won && remaining.length ? "remaining" : hud.courseId);
  const map = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  const [turns, setTurns] = useState(0);
  const turnTo = (next: Page) => {
    setPage(next);
    setTurns(turns + 1);
  };
  // With enlarged text the map and the list can be one long page. Show that the
  // choice did something, even when its page was open, but never before there is one.
  useLayoutEffect(() => {
    if (printed && turns) heading.current?.scrollIntoView({ block: "nearest" });
  }, [turns, printed]);
  const showCourse = (course: CourseId) => {
    map.current?.querySelector<HTMLButtonElement>(`[data-pause-action="journal-${course}"]`)?.focus();
    turnTo(course);
  };
  const filtered = page === "remaining" && remaining.length > 0;
  const current = courses.find(c => c.courseId === page) ?? courses.find(c => c.active)!;
  const next = remaining.find(({ row }) => row.suggested);
  const routeIds = campaign.gates.find(g => g.destination === current.courseId)?.requires ?? [];
  const routes = routeIds.map(id => campaign.objectives.find(o => o.id === id)!);
  const saved = hud.durableFound.length;
  const complete = saved === campaign.objectives.length;
  const status = current.locked ? `Locked · Need ${current.requirement}` : current.legacy ? "Previously unlocked"
    : current.active ? "Current course" : current.courseId === "crown" ? "Open · East tower" : "Open";
  return (
    <div className="campaign-journal" data-atlas={guide || undefined}>
      <div className="journal-summary">
        <span>{printed ? <CrestGlyph size={17} /> : <Star size={16} aria-hidden fill="currentColor" />}
          {saved}/{campaign.objectives.length} saved{pending > 0 && <strong> · {pending} pending</strong>}
        </span>
        {remaining.length > 0 ? (
          <button type="button" data-pause-action="journal-remaining" aria-pressed={filtered}
            onClick={() => turnTo(filtered ? hud.courseId : "remaining")}>
            {filtered ? "Current course" : `Left to find · ${remaining.length}`}
          </button>
        ) : <strong>{complete ? "Collection complete" : "All earned"}</strong>}
      </div>
      <div ref={map} className="journal-islands" role="group" aria-label="Courses">
        {courses.map((course, i) => {
          const earned = course.rows.filter(r => r.status !== "not-earned").length;
          const count = `${earned}/${course.rows.length}`;
          return (
            <button key={course.courseId} type="button" data-pause-action={`journal-${course.courseId}`}
              aria-label={`${labels[course.courseId]} ${count} earned, ${course.name}${course.locked ? ", locked" : course.legacy ? ", previously unlocked" : ""}`}
              aria-pressed={!filtered && current.courseId === course.courseId} onClick={() => turnTo(course.courseId)}>
              {guide ? <KingdomToken course={course.courseId} className="journal-image" /> :
                <span aria-hidden className="journal-image" style={{ backgroundImage: `url("${atlas}")`, backgroundPosition: `${i * 25}% center` }} />}
              <span>{labels[course.courseId]}</span>{" "}
              <small>{course.locked && <LockKeyhole size={11} aria-hidden />}{count}</small>
            </button>
          );
        })}
      </div>
      {next && !won && (
        <button type="button" className="journal-guide" data-pause-action="journal-goal" onClick={() => showCourse(next.course.courseId)}>
          <Compass size={17} aria-hidden />
          <span>Try next · <strong>{next.row.name}</strong> in {next.course.name}</span>
        </button>
      )}
      <section key={filtered ? "remaining" : current.courseId} aria-labelledby="journal-page"
        data-menu-scroll className="journal-page">
        <div ref={heading} className="journal-page-heading">
          <h3 id="journal-page">{filtered ? `Left to find · ${remaining.length}` : current.name}</h3>
          <span role="status">{filtered ? won ? "Skykeep restored" : "All courses" : status}</span>
        </div>
        <ul>
          {filtered ? remaining.map(({ row, course }) => (
            <CrestLine key={row.id} row={row} guided={guide && !course.locked} from={course.locked ? `${course.name} · Locked` : course.name} />
          )) : current.rows.map(row => <CrestLine key={row.id} row={row} guided={guide && !current.locked} pendingLabel={pendingLabel} />)}
        </ul>
        {!filtered && current.courseId === "crown" && (
          <div className="journal-routes">
            <h4>Routes to the Crown</h4>
            {routes.map(route => (
              <button key={route.id} type="button" data-pause-action={`journal-route-${route.course}`}
                onClick={() => showCourse(route.course)}>
                {hud.found.includes(route.id) ? <Check size={16} aria-label="Earned" /> : <Star size={16} aria-label="Needed" />}
                <strong>{route.name}</strong>
                <span>{courses.find(c => c.courseId === route.course)!.name} ›</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
