// Does cloud shade make a landing edge harder to read? It finds the pixels
// along the rim of every fixed floor in view and compares their contrast with
// the shade off and on, over a minute of drifting clouds.
//   node edges.mjs <server url> <preset> <out.json>
import { writeFileSync } from "node:fs";
import { enter, open } from "../m3-environmental-motion/stage.mjs";

const [url, preset, out] = process.argv.slice(2);
const places = {
  clouds: { "first isle": [0, 1.1, -13], "main hall": [0, 1.1, -31], "far isle": [-4.6, 1.1, -33.7] },
  crown: { terrace: [0, 6.8, -13], "upper deck": [0, 8.1, -35], summit: [1, 16.8, -50] },
};
const { browser, page, problems } = await open(url, { preset, width: 640, height: 400, query: "&p5=living" });
const result = { preset, courses: {} };
for (const [course, spots] of Object.entries(places)) {
  await enter(page, course);
  result.courses[course] = await page.evaluate(async ([course, spots]) => {
    const s = window.stage, { world } = s, rows = {};
    const { useScenery } = await import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === "/src/game/scenery.ts").name);
    const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const light = (px, i) => 0.2126 * linear(px[i * 4]) + 0.7152 * linear(px[i * 4 + 1]) + 0.0722 * linear(px[i * 4 + 2]);
    const shade = on => useScenery.setState({ shadows: on });
    for (const [name, [x, y, z]] of Object.entries(spots)) {
      window.__controlsTest.pose({ course, pos: { x, y, z }, camYaw: 0 });
      s.step(40);
      const cam = world.camera.clone(); cam.updateMatrixWorld(true);
      world.hero.visible = world.blob.visible = false;
      const w = world.renderer.domElement.width, h = world.renderer.domElement.height;
      // Where the shaded stone is: every pixel the shade ever darkens here.
      let contrast = { off: [], on: [] }, darkest = 0, worst = 0;
      for (let t = 10; t <= 70; t += 6) {
        s.at(t);
        shade(false); const plain = s.shot(cam); shade(true); const dim = s.shot(cam);
        const drop = new Uint8Array(w * h);
        for (let i = 0; i < drop.length; i++) { const d = Math.max(plain[i * 4] - dim[i * 4], plain[i * 4 + 1] - dim[i * 4 + 1], plain[i * 4 + 2] - dim[i * 4 + 2]); drop[i] = d; darkest = Math.max(darkest, d); }
        // An edge pixel is shaded stone with, three pixels below or beside it,
        // something the shade leaves alone.
        for (let row = 4; row < h - 4; row += 2) for (let col = 4; col < w - 4; col += 2) {
          const i = row * w + col; if (drop[i] < 4) continue;
          for (const j of [i - 3 * w, i + 3 * w, i - 3, i + 3]) if (!drop[j]) {
            const ratio = px => { const a = light(px, i) + 0.05, b = light(px, j) + 0.05; return a > b ? a / b : b / a; };
            const off = ratio(plain), on = ratio(dim);
            if (off < 1.15) continue; // not an edge anyone can see today
            contrast.off.push(off); contrast.on.push(on); worst = Math.max(worst, off - on);
          }
        }
      }
      world.hero.visible = world.blob.visible = true;
      const middle = v => +v.sort((a, b) => a - b)[v.length >> 1]?.toFixed(3);
      rows[name] = { "edge samples": contrast.off.length, "contrast without shade": middle([...contrast.off]), "contrast under shade": middle([...contrast.on]),
        "still visible under shade, percent": +(100 * contrast.on.filter(v => v >= 1.1).length / Math.max(1, contrast.on.length)).toFixed(1), "darkest step, of 255": darkest };
    }
    return rows;
  }, [course, spots]);
}
result.problems = problems;
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result, null, 1));
await browser.close();
