// How much of each real play view moves by itself in two seconds, while the
// game and the camera hold still. Pip, coins and crests are left out.
//   node survey.mjs <server url> <smart|free> <wide|tall> <preset> <out folder> [every ticks] [query]
// PARTS picks courses by their place on the route, LANES the browsers at once.
import { mkdirSync, writeFileSync } from "node:fs";
import { open, legs } from "./route.mjs";
const [url, mode, shape, preset, out, every = 90, query = ""] = process.argv.slice(2);
const [width, height] = shape === "tall" ? [234, 506] : [480, 300];
mkdirSync(out, { recursive: true });
// Each browser takes a part of the route, and starts drawing on entering it.
const parts = process.env.PARTS ? JSON.parse(process.env.PARTS) : [[0, 1], [2, 3], [5, 7], [9, 9], [10, 13], [15, 17], [19, 21], [23, legs.length - 1]];
const started = Date.now();
const lanes = +(process.env.LANES ?? 2), waiting = parts.map((p, i) => [p, i]), results = [];
const inLanes = work => Promise.all(Array.from({ length: lanes }, async () => { for (let job; (job = waiting.shift());) results[job[1]] = await work(job[0], job[1]); })).then(() => results);
const rows = (await inLanes(async ([a, b], part) => {
  const { browser, page, problems } = await open({ width, height, mode, preset, url, query });
  const found = await page.evaluate(async ([a, b, every]) => {
    const T = window.T, { world, sim } = T, out = [];
    // The two cameras differ by a few ticks, so count courses instead.
    let leg = 0, course = sim.level.id;
    const note = () => { if (sim.level.id !== course) { course = sim.level.id; leg++; } };
    while (leg < a) { if (!await T.step()) return { out, error: "ended early" }; note(); }
    await T.begin();
    let since = 0, error = "";
    try {
      while (leg <= b) {
        if (!await T.step()) break;
        const was = leg; note();
        if (was !== leg) since = 0;
        if (leg > b) break;
        since++;
        if (sim.mode !== "play" || since % every !== 30) continue;
        const shown = T.draw(), clock = [world.presentation.course, world.presentation.courseAir];
        const first = T.scenery(), [w, h] = T.size(), moved = new Uint8Array(w * h);
        const near = [];
        for (let s = 0; s < 4; s++) {
          T.drift(.5);
          const now = T.scenery(); let n = 0;
          for (let i = 0, k = 0; i < now.length; i += 4, k++)
            if (Math.max(Math.abs(now[i] - first[i]), Math.abs(now[i + 1] - first[i + 1]), Math.abs(now[i + 2] - first[i + 2])) >= 12) { n++; moved[k] = 1; }
          near.push(+(n / w / h * 100).toFixed(2));
        }
        [world.presentation.course, world.presentation.courseAir] = clock;
        // Thirds of the picture, from the top.
        const thirds = [0, 0, 0]; let all = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (moved[(h - 1 - y) * w + x]) { all++; thirds[Math.min(2, Math.floor(y / h * 3))]++; }
        const blob = async o => { const b = new Uint8Array(await (await o.convertToBlob({ type: "image/jpeg", quality: .8 })).arrayBuffer()); let t = ""; for (const v of b) t += String.fromCharCode(v); return btoa(t); };
        out.push({ leg, course: sim.level.id, tick: T.tick, since, crests: sim.durableFound.size,
          pos: ["x", "y", "z"].map(k => +sim.player.pos[k].toFixed(1)), yaw: +sim.camYaw.toFixed(2), speed: +Math.hypot(sim.player.vel.x, sim.player.vel.z).toFixed(1),
          half: near, moved: +(all / w / h * 100).toFixed(2), thirds: thirds.map(n => +(n / (w * h / 3) * 100).toFixed(2)),
          image: await blob(T.picture(shown)), heat: await blob(T.picture(first, 1, .8, moved)) });
      }
    } catch (e) { error = String(e).slice(0, 300); }
    return { out, error };
  }, [a, b, +every]);
  await browser.close();
  if (found.error || problems.length) console.log("part", part, found.error, problems.slice(0, 3));
  return found.out;
})).flat();
for (const r of rows) {
  const name = `${String(r.leg).padStart(2, "0")}-${r.course}-${r.since}`;
  writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.image, "base64")); writeFileSync(`${out}/${name}-heat.jpg`, Buffer.from(r.heat, "base64"));
  r.name = name; delete r.image; delete r.heat;
}
writeFileSync(`${out}/rows.json`, JSON.stringify(rows, null, 1));
const by = {}; for (const r of rows) (by[r.course] ??= []).push(r.moved);
console.log(mode, shape, preset, rows.length, "views in", Math.round((Date.now() - started) / 1000) + " s");
for (const [c, v] of Object.entries(by)) { v.sort((x, y) => x - y); console.log("  ", c.padEnd(7), v.length, "views, moved % least", v[0], "middle", v[v.length >> 1], "most", v.at(-1), "| under 1%:", v.filter(x => x < 1).length); }
