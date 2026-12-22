// The game's own ending, stepped by hand: does the courtyard carry on behind
// the cards, does Before still match the build this work started from, and
// does the ending leave Pip, the camera and the simulation where they were?
//   node ending.mjs <url before this work> <url of this branch> <preset> <out folder>
import { mkdirSync, writeFileSync } from "node:fs";
import { enter, open } from "../m3-environmental-motion/stage.mjs";

const [base, branch, preset, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// Seconds after the crest card closes. The reveal ends at 2.65.
const marks = [0, 1, 2, 3, 5, 7];
const runs = {
  "earlier build": [base, ""],
  before: [branch, "&p5=living&view=before"],
  after: [branch, "&p5=living"],
  "after, reduced motion": [branch, "&p5=living", { calm: true }],
  "after, wind off": [branch, "&p5=living", { wind: false }],
};

async function run([url, query, { calm = false, wind = true } = {}]) {
  const { browser, page, problems } = await open(url, { preset, query, width: 480, height: 300 });
  await enter(page, "keep");
  const result = await page.evaluate(async ({ marks, calm, wind }) => {
    const s = window.stage, { world, sim } = s;
    const load = path => import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === path).name);
    const { directViews } = await load("/src/game/view-director.ts"), { useViewing } = await load("/src/game/viewing.ts");
    s.at(20);
    s.calm(calm); s.wind(wind);
    // The finale was saved, and Pip has just landed at home.
    Object.assign(sim, { revealPending: true, collectionPending: false });
    const views = directViews(world, sim, () => {}, () => false);
    views.celebrate();
    const state = () => JSON.stringify([sim.replayState(), world.camera.matrixWorld.elements, world.hero.position.toArray(), world.hero.rotation.toArray()]);
    const held = state(), gl = world.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const shots = [], cards = [], air = [];
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const g = canvas.getContext("2d");
    // Every frame runs in full. Only the compared ones reach the screen.
    const { renderer } = world, draw = renderer.render, hz = 20;
    for (let frame = 0; frame <= marks.at(-1) * hz; frame++) {
      const wanted = marks.includes(frame / hz);
      renderer.render = wanted ? draw : () => {};
      views.render(frame ? 1 / hz : 0);
      if (!wanted) continue;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const image = g.createImageData(w, h);
      for (let y = 0; y < h; y++) image.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
      g.putImageData(image, 0, 0);
      let raw = ""; for (let i = 0; i < px.length; i += 32768) raw += String.fromCharCode(...px.subarray(i, i + 32768));
      shots.push({ raw: btoa(raw), jpg: canvas.toDataURL("image/jpeg", 0.88).split(",")[1] });
      cards.push(useViewing.getState().mode); air.push(+world.presentation.air.toFixed(2));
    }
    return { shots, cards, air, untouched: state() === held };
  }, { marks, calm, wind });
  await browser.close();
  return { ...result, problems };
}

// Two browsers at a time, so a busy machine still answers.
const names = Object.keys(runs), queue = [...names], done = {};
await Promise.all([0, 1].map(async () => { for (let n; (n = queue.shift());) done[n] = await run(runs[n]); }));
const pixels = shot => Buffer.from(shot.raw, "base64");
const apart = (a, b, least) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) >= least) n++;
  return n;
};
const report = { preset, seconds: marks, "pixels in a frame": pixels(done.before.shots[0]).length / 4,
  "Before against the earlier build, pixels apart at each moment": marks.map((_, i) => apart(pixels(done.before.shots[i]), pixels(done["earlier build"].shots[i]), 1)) };
for (const n of names) {
  const { shots, cards, air, untouched, problems } = done[n], [a, b] = shots.slice(-2).map(pixels);
  report[n] = { cards, air, "pixels that change at all between 5 s and 7 s": apart(a, b, 1), "percent of the picture that visibly changes": +(100 * apart(a, b, 12) / (a.length / 4)).toFixed(2),
    "Pip, the camera and the simulation untouched": untouched, problems };
  shots.forEach((shot, i) => { if (n === "before" || n === "after") writeFileSync(`${out}/ending-${preset}-${n}-${marks[i]}s.jpg`, Buffer.from(shot.jpg, "base64")); });
}
writeFileSync(`${out}/ending-${preset}.json`, JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
