// What moves with the wind on, what changes when it is held, and what a frame
// costs to draw.
//   node motion.mjs <server url> <high|balanced|performance> <out.json> [query]
// Performance starts with the wind off. The script turns it on, as a player can.
import { writeFileSync } from "node:fs";
import { courses, enter, open, windy } from "./stage.mjs";

const [url, preset, out, query = ""] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset, query });
const result = { preset, query, courses: {} };
for (const course of courses) {
  await enter(page, course);
  result.courses[course] = await page.evaluate(source => {
    const s = window.stage, test = new RegExp(source);
    const moves = {}, meshes = s.meshes(test);
    // Each object alone: most pixels changed by 12 or more within 0.4 s.
    for (const mesh of meshes) {
      const view = s.frame(mesh);
      s.alone([mesh], view, eye => {
        let last, most = 0;
        for (const t of [2, 2.4, 2.8, 3.2, 3.6]) {
          s.at(t);
          const px = s.shot(eye);
          if (last) most = Math.max(most, s.changed(last, px, 12));
          last = px;
        }
        moves[mesh.name] = Math.max(moves[mesh.name] ?? 0, most);
      });
    }
    // All of them together in front of the sky, through the frame path a
    // player uses. Any pixel that differs at all counts.
    const sky = s.drawn().filter(o => o.material === s.world.skyMat);
    const views = { play: s.world.camera, high: s.look([0, 9, 14], [0, 7, -30], 60) }, hold = {};
    for (const [name, view] of Object.entries(views)) {
      s.at(0);
      s.step(2400);
      s.alone([...meshes, ...sky], view, eye => {
        const shots = [s.shot(eye)], names = [];
        const then = (label, act) => { act(); shots.push(s.shot(eye)); names.push(label); };
        then("one frame of wind", () => s.step(1));
        then("wind switched off", () => { s.wind(false); s.step(1); });
        then("ten seconds off", () => s.step(200));
        then("wind switched on", () => { s.wind(true); s.step(1, 0); });
        then("reduced motion on", () => { s.calm(true); s.step(1); });
        then("ten seconds reduced", () => s.step(200));
        then("reduced motion off", () => { s.calm(false); s.step(1, 0); });
        then("one frame of wind again", () => s.step(1));
        hold[name] = Object.fromEntries(names.map((n, i) => [n, s.changed(shots[i], shots[i + 1], 1)]));
      });
    }
    // Shadows are drawn on demand. Ask for them, so every frame counts alike.
    s.at(5);
    s.world.renderer.shadowMap.needsUpdate = true;
    s.shot();
    const { render, programs } = s.world.renderer.info;
    return { moves, hold, cost: { calls: render.calls, triangles: render.triangles, programs: programs.length } };
  }, windy[course].source);
}
result.problems = problems;
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(preset, query || "after", "problems", problems.length, problems.slice(0, 2).join(" | "));
for (const [course, { moves, hold, cost }] of Object.entries(result.courses)) {
  console.log(" " + course, Object.entries(moves).map(([k, v]) => `${k} ${v}`).join(", "));
  for (const [view, row] of Object.entries(hold)) console.log("   hold/" + view, Object.values(row).join(" "));
  console.log("   cost", JSON.stringify(cost));
}
await browser.close();
