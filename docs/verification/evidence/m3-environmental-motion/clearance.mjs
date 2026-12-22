// How close the gate banners come to the stone around them. It runs the
// game's own banner code through ten minutes of wind, 20 times a second,
// against the finished gates on screen.
//   node clearance.mjs <server url> <out.json>
import { writeFileSync } from "node:fs";
import { enter, open } from "./stage.mjs";

const [url, out] = process.argv.slice(2);
const { browser, page, problems } = await open(url, { preset: "balanced" });
await enter(page, "keep");
const result = await page.evaluate(async () => {
  const s = window.stage, { level } = s.sim, step = 0.01, wide = 111, tall = 190;
  const { archSilk } = await import("/src/game/art/court-banner.ts");
  const silk = archSilk(level, null), p = silk.mesh.geometry.attributes.position, flat = Float32Array.from(p.array);
  const stones = s.meshes(/^(skykeep-arches|gate-(frame|backing)-.+|terrain-masonry|garden-(coping|inlay)|court-enamel)$/);
  const bays = level.doors.flatMap(d => [-1, 1].map(side => {
    const x = d.x + side * 1.47, rail = d.z + (d.course === "crown" ? 0.179 : 0.22);
    const left = x - 0.55, low = 0.4, front = new Float32Array(wide * tall).fill(-Infinity);
    // The front of the stone at every centimeter around this banner.
    for (const mesh of stones) {
      const g = mesh.geometry, q = g.attributes.position, n = g.index ? g.index.count : q.count, v = new mesh.position.constructor();
      const at = i => v.fromBufferAttribute(q, g.index ? g.index.getX(i) : i).applyMatrix4(mesh.matrixWorld).toArray();
      for (let i = 0; i < n; i += 3) {
        const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
        const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-9) continue;
        const from = k => Math.min(a[k], b[k], c[k]), to = k => Math.max(a[k], b[k], c[k]);
        for (let u = Math.max(0, Math.ceil((from(0) - left) / step)); u < wide && left + u * step <= to(0); u++)
          for (let w = Math.max(0, Math.ceil((from(1) - low) / step)); w < tall && low + w * step <= to(1); w++) {
            const X = left + u * step, Y = low + w * step;
            const e = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / det, f = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / det;
            if (e < -1e-6 || f < -1e-6 || e + f > 1 + 1e-6) continue;
            const Z = e * a[2] + f * b[2] + (1 - e - f) * c[2], k = w * wide + u;
            // A gem may stand out past the rail. The lintel above does not count.
            if (Z <= rail + 0.1 && Z > front[k]) front[k] = Z;
          }
      }
    }
    const cloth = [];
    for (let i = 0; i < p.count; i++)
      if (Math.abs(flat[i * 3] - x) < 0.5 && Math.abs(flat[i * 3 + 2] - rail) < 0.3 && flat[i * 3 + 1] < 2.12) cloth.push(i);
    return { name: `${d.course} ${side < 0 ? "left" : "right"}`, left, low, front, cloth };
  }));
  const closest = {};
  for (const [label, gusts] of [["before", false], ["now", true]]) {
    const least = bays.map(() => Infinity);
    for (let t = 2; t < 602; t += 0.05) {
      silk.wave(t, true, gusts);
      bays.forEach((bay, n) => {
        for (const i of bay.cloth) {
          const u = Math.round((p.getX(i) - bay.left) / step), w = Math.round((p.getY(i) - bay.low) / step);
          if (u >= 0 && w >= 0 && u < wide && w < tall) least[n] = Math.min(least[n], p.getZ(i) - bay.front[w * wide + u]);
        }
      });
    }
    closest[label] = Object.fromEntries(bays.map((bay, n) => [bay.name, +(least[n] * 100).toFixed(1)]));
  }
  return { stones: [...new Set(stones.map(m => m.name))], "closest, in centimeters": closest };
});
writeFileSync(out, JSON.stringify({ ...result, problems }, null, 1) + "\n");
console.log(JSON.stringify(result), "problems", problems.length);
await browser.close();
