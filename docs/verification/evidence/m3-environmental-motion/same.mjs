// Prove that the Before view is still today's picture. Draws the same moments
// on two servers and compares every pixel of the finished frame. Today's
// version is drawn twice as a control, so run-to-run noise cannot hide here.
//   node same.mjs <server at c27e2f9> <this branch> <preset> <out.json> [m2 | Before query]
// With "m2" both servers run the ordinary game, which must not have changed.
// The Before query is the breeze's, "&p5=breeze&view=before", unless given.
import { writeFileSync } from "node:fs";
import { courses, enter, open } from "./stage.mjs";

const [base, branch, preset, out, what = "&p5=breeze&view=before"] = process.argv.slice(2);
const ordinary = what === "m2";
const places = ordinary ? courses.slice(0, 2) : courses;
const moments = [["windy", true, false, 7.3], ["wind off", false, false, 7.3], ["reduced motion", true, true, 7.3], ["later", true, false, 95.1]];

async function capture(url, query) {
  const { browser, page, problems } = await open(url, { preset, width: 400, height: 250, query });
  const frames = {};
  // A development server runs the 16-crest game unless it is told otherwise.
  const stage = await page.evaluate(() => window.stage.sim.context.stage);
  if ((stage === "integrated") === !!ordinary) throw new Error(`${url} runs the ${stage} game`);
  for (const course of places) {
    await enter(page, course);
    Object.assign(frames, await page.evaluate(([course, moments]) => {
      const s = window.stage, out = {};
      // Pip breathes on real time. Everything else follows the held clock.
      s.world.hero.visible = false;
      const views = { play: undefined, high: s.look([0, 9, 14], [0, 7, -30], 60), side: s.look([9, 5, 6], [-6, 2, -12], 60) };
      for (const [name, wind, calm, t] of moments) {
        s.wind(wind); s.calm(calm); s.at(t);
        for (const [view, camera] of Object.entries(views)) {
          const px = s.shot(camera);
          let text = "";
          for (let i = 0; i < px.length; i += 8192) text += String.fromCharCode(...px.subarray(i, i + 8192));
          out[`${course}/${name}/${view}`] = btoa(text);
        }
      }
      s.world.hero.visible = true;
      return out;
    }, [course, moments]));
  }
  await browser.close();
  return { frames, problems };
}

const [today, again, before] = await Promise.all([
  capture(base, ""), capture(base, ""), capture(branch, ordinary ? "" : what),
]);
const rows = {}, differ = (x, y) => {
  const p = Buffer.from(x, "base64"), q = Buffer.from(y, "base64");
  if (p.length !== q.length) return "size";
  let n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++;
  return n;
};
for (const key of Object.keys(today.frames)) rows[key] = {
  control: differ(today.frames[key], again.frames[key]), before: differ(today.frames[key], before.frames[key]),
};
const problems = [...today.problems, ...again.problems, ...before.problems];
const game = ordinary ? "ordinary" : "integrated";
writeFileSync(out, JSON.stringify({ game, preset, pixels: 400 * 250, rows, problems }, null, 1) + "\n");
const wrong = Object.entries(rows).filter(([, r]) => r.before || r.control);
console.log(`${game} ${preset}: ${Object.keys(rows).length} frames, Before differs in ${Object.values(rows).filter(r => r.before).length}, control differs in ${Object.values(rows).filter(r => r.control).length}, problems ${problems.length}`);
for (const [k, r] of wrong) console.log("  ", k, "before", r.before, "control", r.control);
