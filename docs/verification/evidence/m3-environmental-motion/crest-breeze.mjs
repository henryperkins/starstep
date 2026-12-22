// The crest catch and the shared breeze together. Earns the Courtyard Trail
// crest in the middle of a gust and steps the renderer while the card is open.
//   node crest-breeze.mjs <integrated dev server> <out.json>
import { writeFileSync } from "node:fs";
import { enter, open, windy } from "./stage.mjs";
const [url, out] = process.argv.slice(2);
const runs = await Promise.all(["after", "before"].map(async view => {
  const { browser, page, problems } = await open(url, { preset: "balanced", query: `&p5=breeze&view=${view}` });
  await enter(page, "keep");
  const cases = await page.evaluate(names => {
    const s = window.stage, { world, sim } = s, test = new RegExp(names), rows = [];
    const V = world.hero.position.constructor;
    const star = sim.stars.find(c => c.id === "keep-courtyard");
    for (const [name, wind, calm] of [["wind on", true, false], ["wind off", false, false], ["reduced motion", true, true]]) {
      s.wind(true); s.calm(false); s.at(7.3);
      s.wind(wind); s.calm(calm); s.step(1);
      const scenery = () => { const eye = s.look([0, 9, 14], [0, 7, -30], 60); return s.alone(s.meshes(test), eye, cam => s.shot(cam)); };
      const grip = () => { const c = world.catcher?.crest, p = world.pip?.paw; if (!c || !p) return null;
        world.scene.updateMatrixWorld(true);
        return +new V().setFromMatrixPosition(c.matrixWorld).distanceTo(new V().setFromMatrixPosition(p.matrixWorld)).toFixed(3); };
      sim.crestId = star.id; sim.mode = "crest"; sim.effectEpoch++;
      s.step(1);
      const caught = !!world.catcher?.crest, start = world.presentation.air;
      s.step(30); // past the flight and into the hold
      const held = grip(), first = scenery();
      s.step(60);
      const later = grip(), second = scenery(), end = world.presentation.air;
      sim.mode = "play"; sim.crestId = null;
      s.step(1);
      const cleared = !world.catcher?.crest;
      s.step(20);
      const third = scenery();
      rows.push({ name, caught, gripAfter1_5s: held, gripAfter4_5s: later, airWhileHeld: +(end - start).toFixed(4),
        sceneryPixelsWhileHeld: s.changed(first, second, 1), cleared,
        airAfterContinue: +(world.presentation.air - end).toFixed(3), sceneryPixelsAfterContinue: s.changed(second, third, 1) });
    }
    return rows;
  }, windy.keep.source);
  await browser.close();
  return { view, cases, problems };
}));
writeFileSync(out, JSON.stringify(runs, null, 1) + "\n");
for (const r of runs) { console.log(r.view, "problems", r.problems.length, r.problems.slice(0, 2)); console.table(r.cases); }
