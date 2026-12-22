// Record the play views the motion review names, on the recorded route: as they
// play, with the wind off and with reduced motion. Standing views take all
// three in one sitting. "-phone" is the same view on a phone-shaped screen.
//   node sequences.mjs <server url> <out folder> <query> [browsers] [only names...]
// TAKES=after,off,reduced picks the takes.
// Writes frames to <out>/<take>/<view>/, a map of what moved to
// <out>/after/<view>-map/ and one line of numbers per take to <out>/log.jsonl.
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { open } from "./route.mjs";
const [url, out, query, lanes = 2, ...only] = process.argv.slice(2);
// Where each clip starts: the course by its place on the route, then ticks
// since arriving. "ring-horizon" is a close look at the far instruments.
const views = {
  "keep-meadow-gate": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 0, "from": 25, "to": 290},
  "keep-ring-gate": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 2, "from": 430, "to": 665},
  "keep-western-bend": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 10, "from": 270, "hold": 6},
  "keep-gates": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 2, "from": 590, "hold": 6, "map": true},
  "keep-spring": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 10, "from": 72, "hold": 6},
  "keep-homecoming": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 26, "from": 8, "hold": 8},
  "meadow-climb": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 1, "from": 25, "to": 345},
  "meadow-hedge": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 13, "from": 100, "to": 480},
  "meadow-tree": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 13, "from": 205, "hold": 6},
  "meadow-look-around": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 1, "from": 60, "hold": 8, "orbit": 6.283},
  "ring-boarding": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 3, "from": 330, "to": 740},
  "ring-shuttle": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 3, "from": 575, "hold": 9, "map": true},
  "ring-shuttle-phone": {"mode": "free", "shape": "tall", "preset": "balanced", "leg": 3, "from": 575, "hold": 10},
  "ring-first-isle": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 3, "from": 200, "hold": 6, "map": true},
  "ring-first-isle-phone": {"mode": "free", "shape": "tall", "preset": "balanced", "leg": 3, "from": 200, "hold": 6, "map": true},
  "ring-western-isles": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 5, "from": 330, "to": 690},
  "ember-stair": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 17, "from": 60, "to": 420},
  "ember-chimney": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 17, "from": 480, "to": 780},
  "ember-furnaces": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 17, "from": 320, "hold": 6, "map": true},
  "ember-furnaces-phone": {"mode": "free", "shape": "tall", "preset": "balanced", "leg": 17, "from": 320, "hold": 6, "map": true},
  "ember-machinery": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 17, "from": 700, "hold": 6},
  "ember-heat": {"mode": "free", "shape": "wide", "preset": "high", "leg": 17, "from": 205, "hold": 6},
  "crown-carriages": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 25, "from": 200, "to": 880},
  "crown-terrace": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 25, "from": 300, "hold": 6, "map": true},
  "crown-terrace-phone": {"mode": "free", "shape": "tall", "preset": "balanced", "leg": 25, "from": 300, "hold": 6, "map": true},
  "crown-climb-out": {"mode": "smart", "shape": "wide", "preset": "balanced", "leg": 25, "from": 1150, "to": 1478},
  "crown-summit": {"mode": "free", "shape": "wide", "preset": "balanced", "leg": 25, "from": 1395, "hold": 6, "map": true},
  "ring-horizon": {"mode": "free", "shape": "big", "preset": "balanced", "leg": 3, "from": 200, "hold": 8, "map": true},
};
const sizes = { wide: [640, 400], tall: [270, 584], big: [1440, 900] }, held = { off: { wind: false }, reduced: { calm: true } };
const jobs = Object.entries(views).filter(([n]) => !only.length || only.includes(n)).map(([view, j]) => ({ view, ...j }));
const wanted = (process.env.TAKES ?? "after,off,reduced").split(",");
const still = jobs.filter(j => j.hold).map(j => ({ part: [j], takes: wanted }));
const moving = Object.values(jobs.filter(j => !j.hold).reduce((o, j) => { (o[[j.mode, j.shape, j.preset].join()] ??= []).push(j); return o; }, {}))
  .flatMap(part => wanted.map(take => ({ part: part.sort((a, b) => a.leg - b.leg || a.from - b.from), takes: [take] })));
const queue = [...moving, ...still], started = Date.now(), log = `${out}/log.jsonl`;
mkdirSync(out, { recursive: true });
async function work() {
  for (let job; (job = queue.shift());) {
    const { part, takes } = job, { mode, shape, preset } = part[0], [width, height] = sizes[shape];
    const { browser, page, problems } = await open({ mode, preset, width, height, url, query });
    page.setDefaultTimeout(0);
    await page.exposeFunction("keep", (take, name, first, frames) => {
      mkdirSync(`${out}/${take}/${name}`, { recursive: true });
      frames.forEach((f, i) => writeFileSync(`${out}/${take}/${name}/${String(first + i).padStart(3, "0")}.jpg`, Buffer.from(f, "base64")));
    });
    const rows = await page.evaluate(async ({ part, takes, held }) => {
      const T = window.T, { world, sim } = T, rows = [];
      const b64 = async o => { const b = new Uint8Array(await (await o.convertToBlob({ type: "image/jpeg", quality: .86 })).arrayBuffer()); let t = ""; for (const v of b) t += String.fromCharCode(v); return btoa(t); };
      const set = (take = {}) => { T.useScenery.setState({ wind: take.wind ?? true }); calm = take.calm ?? false; };
      // Reduced motion also turns Smart Follow off, and then the recorded keys
      // steer Pip somewhere else. So only the drawing sees it, and all three
      // takes walk the same steps.
      let calm = false;
      for (const part of ["sync", "render"]) {
        const draw = world[part].bind(world);
        world[part] = (...given) => {
          const { prefs } = sim;
          sim.prefs = { ...prefs, reducedMotion: calm };
          try { return draw(...given); } finally { sim.prefs = prefs; }
        };
      }
      let leg = 0, course = sim.level.id, since = 0;
      const step = async () => { if (!await T.step()) return false; since++; if (sim.level.id !== course) { course = sim.level.id; leg++; since = 0; } return true; };
      const shoot = async (take, name, i) => window.keep(take, name, i, [await b64(T.picture(T.draw()))]);
      const where = () => [sim.player.pos.x, sim.player.pos.y, sim.player.pos.z, sim.camYaw].map(v => +v.toFixed(3));
      try {
        while (leg < part[0].leg && await step());
        await T.begin();
        for (const { view, leg: at, from, to, fps = 12, hold, orbit = 0, settle = 120, map } of part) {
          // Hold the scenery half a second before each clip, and only for as
          // long as it lasts.
          while ((leg < at || since < from - (hold ? 0 : 30)) && await step());
          if (!hold) { set(held[takes[0]]); while (since < from && await step()); }
          const every = 60 / fps, first = where();
          if (!hold) {
            let n = 0; for (let i = 0; since < to && leg === at; i++) { if (i % every === 0) await shoot(takes[0], view, n++); if (!await step()) break; }
            rows.push({ view, take: takes[0], frames: n, first, last: where() }); set(); continue;
          }
          const src = path => import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === path)?.name ?? path);
          const { Input, setTouchMove } = await src("/src/game/input.ts"), idle = new Input();
          const rest = () => { idle.beginFrame(); sim.step(1 / 60, true, idle); idle.clearEdges(); };
          setTouchMove(0, 0);
          for (let i = 0; i < settle; i++) { rest(); world.sync(sim, 1 / 60); }
          const yaw = sim.camYaw;
          for (const take of takes) {
            set(held[take]);
            const n = (take === "after" ? hold : 4) * 60; let shots = 0;
            if (take !== "after") for (let i = 0; i < 30; i++) { rest(); world.sync(sim, 1 / 60); }
            for (let i = 0; i < n; i++) {
              rest();
              if (orbit) { sim.camYaw = yaw + orbit * i / n; sim.camManual = 2; }
              world.sync(sim, 1 / 60);
              if (i % every === 0) await shoot(take, view, shots++);
            }
            let moved;
            if (map || take !== "after") {
              // Brightest minus darkest over six seconds, with Pip, coins and the game held.
              let lo, hi;
              const range = () => { const px = T.scenery(), n = px.length / 4; lo ??= new Uint8Array(n).fill(255); hi ??= new Uint8Array(n);
                for (let i = 0, k = 0; i < n; i++, k += 4) { const v = .3 * px[k] + .59 * px[k + 1] + .11 * px[k + 2]; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; } };
              range(); for (let i = 0; i < 18; i++) { T.drift(1 / 3); range(); }
              const [w, h] = T.size(), heat = new Uint8Array(w * h); let strong = 0, any = 0;
              for (let i = 0; i < heat.length; i++) { const d = hi[i] - lo[i]; heat[i] = d >= 12 ? 1 : 0; strong += d >= 12; any += d > 0; }
              moved = { "percent that visibly moves": +(100 * strong / heat.length).toFixed(2), "percent that changes at all": +(100 * any / heat.length).toFixed(2) };
              if (take === "after") await window.keep(take, view + "-map", 0, [await b64(T.picture(T.scenery(), 1, .86, heat))]);
            }
            rows.push({ view, take, frames: shots, moved, first, last: where() });
          }
          idle.dispose(); set(); break; // the route's timing is gone after standing still
        }
      } catch (e) { rows.push({ view: part.map(p => p.view).join(), takes, error: String(e).slice(0, 300) }); }
      return rows;
    }, { part, takes, held });
    await browser.close();
    for (const r of rows) appendFileSync(log, JSON.stringify({ ...r, problems: problems.length ? problems.slice(0, 3) : undefined }) + "\n");
  }
}
await Promise.all(Array.from({ length: +lanes }, work));
console.log(jobs.length + " views in " + Math.round((Date.now() - started) / 1000) + " s");
