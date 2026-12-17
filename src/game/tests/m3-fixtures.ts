// Test-only M3 area bindings for courses that are not built yet. Never imported by runtime code.
import { m3AreaBindings, type AreaBindings } from "@/game/content/review-context";
import { plat, type CourseId, type Level, type StarDef } from "@/game/levels";

export function fixtureLevel(id: CourseId, stars: StarDef[]): Level {
  const reds = stars.some((star) => star.reds);
  return {
    id, name: `${id} fixture`, subtitle: "", tip: "", skyTop: "#000000", skyBottom: "#000000", fog: "#000000",
    spawn: { x: 0, y: 1.1, z: 0, yaw: 0 }, killY: -10, lava: false,
    solids: [plat(0, 0, 0, 20, 20, 1, "stone")],
    coins: reds ? Array.from({ length: 8 }, (_, i) => ({ id: `${id}-r${i}`, x: i - 4, y: 1, z: 4, red: true })) : [],
    stars, enemies: [], doors: [], checkpoints: [], props: [],
  };
}
export const star = (id: string, reds?: number): StarDef => ({ id, name: id, x: 0, y: 1.5, z: -4, ...(reds ? { reds } : {}) });
export const area = (level: Level) => () => ({ level, attempts: [], assets: [] });

/** Real Keep and Meadow plus graybox stand-ins for Ring, Ember and Crown. */
export const fixtureBindings: AreaBindings = {
  ...m3AreaBindings,
  clouds: { graybox: area(fixtureLevel("clouds", [star("clouds-far"), star("clouds-secret"), star("clouds-reds", 8), star("clouds-mastery")])) },
  ember: { graybox: area(fixtureLevel("ember", [star("ember-vault"), star("ember-secret"), star("ember-reds", 8), star("ember-mastery")])) },
  crown: { graybox: area(fixtureLevel("crown", [star("crown-finale")])) },
};
