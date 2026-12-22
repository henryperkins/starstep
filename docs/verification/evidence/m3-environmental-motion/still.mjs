// What still changes while the wind is held. It looks at every object in the
// course, not only the ones listed as wind-driven, so nothing can be missed.
//   node still.mjs <server url> <high|balanced|performance> <out.json> [query]
import { writeFileSync } from "node:fs";
import { courses, enter, open } from "./stage.mjs";

const [url, preset, out, query = ""] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset, query });
const result = { preset, query, courses: {} };
for (const course of courses) {
  await enter(page, course);
  result.courses[course] = await page.evaluate(() => {
    const s = window.stage, view = s.look([0, 7, 16], [0, 8.5, -30], 62);
    // Many objects have no name. Find the field of the world that holds them.
    const owner = new Map();
    for (const [field, held] of Object.entries(s.world))
      for (const o of Array.isArray(held) ? held : [held]) if (o?.isMesh) owner.set(o, field);
    for (const o of s.drawn()) if (o.material === s.world.lavaMat) owner.set(o, "lava");
    const label = o => o.material === s.world.skyMat ? "sky" : o.name || `${o.parent?.name || owner.get(o) || "unknown"}/${o.geometry.type}`;
    // Ten seconds of play, with each object drawn alone at both ends.
    const over = () => {
      const seen = new Map();
      const look = act => s.drawn().forEach(o => s.alone([o], view, eye => act(o, s.shot(eye))));
      look((o, px) => seen.set(o, px));
      s.step(200);
      const moved = {};
      look((o, px) => {
        const n = seen.has(o) ? s.changed(seen.get(o), px, 1) : 0;
        if (n) moved[label(o)] = (moved[label(o)] ?? 0) + n;
      });
      return moved;
    };
    s.at(0);
    s.step(600);
    const looked = s.drawn().length, on = over();
    s.wind(false); s.step(1);
    const off = over();
    s.wind(true); s.calm(true); s.step(1);
    const calm = over();
    s.calm(false);
    return { looked, "wind on": on, "wind off": off, "reduced motion": calm };
  });
}
result.problems = problems;
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(preset, query || "after", "problems", problems.length, problems.slice(0, 2).join(" | "));
for (const [course, r] of Object.entries(result.courses)) for (const k of ["wind on", "wind off", "reduced motion"])
  console.log(` ${course} ${k}:`, Object.entries(r[k]).map(([n, v]) => `${n} ${v}`).join(", ") || "nothing");
await browser.close();
