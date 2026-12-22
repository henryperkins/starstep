// What the living scenery costs: work per frame before anything is drawn, and
// what a frame draws. Before and After take turns in one page, so a busy
// machine slows both alike.
//   node cost.mjs <server url> <high|balanced|performance> <out.json>
import { writeFileSync } from "node:fs";
import { courses, enter, open } from "../m3-environmental-motion/stage.mjs";

const [url, preset, out] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset, query: "&p5=living" });
const result = { preset, courses: {} };
for (const course of courses) {
  await enter(page, course);
  result.courses[course] = await page.evaluate(async () => {
    const s = window.stage, { world, sim } = s, { renderer } = world, draw = renderer.render;
    const { useProduction } = await import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === "/src/game/production.ts").name);
    const median = v => v.sort((a, b) => a - b)[v.length >> 1], times = { before: [], after: [] }, drawn = {};
    const show = view => useProduction.setState({ after: view === "after" });
    s.at(20);
    for (const view of ["before", "after"]) {
      show(view); s.step(2); s.shot(); s.step(2);
      renderer.shadowMap.needsUpdate = true;
      s.shot();
      const { render, programs } = renderer.info;
      drawn[view] = { calls: render.calls, triangles: render.triangles, programs: programs.length };
    }
    renderer.render = () => {};
    for (let round = 0; round < 24; round++) for (const view of round % 2 ? ["after", "before"] : ["before", "after"]) {
      show(view);
      world.sync(sim, 1 / 60); world.render(sim);
      const start = performance.now();
      for (let i = 0; i < 40; i++) { world.sync(sim, 1 / 60); world.render(sim); }
      times[view].push((performance.now() - start) / 40);
    }
    renderer.render = draw;
    return { drawn, "milliseconds of work per frame": { before: +median(times.before).toFixed(3), after: +median(times.after).toFixed(3) } };
  });
}
result.problems = problems;
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(preset, "problems", problems.length);
for (const [course, r] of Object.entries(result.courses)) console.log(" " + course, JSON.stringify(r));
await browser.close();
