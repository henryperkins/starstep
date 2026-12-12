import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { verify } from "../verify.mjs";
import { group, shots } from "../routes.mjs";

const root = resolve(process.argv[2]),
  { result, m, runs, traces } = verify(root);
const folder = join(root, "reports");
mkdirSync(folder, { recursive: true });
const json = (name, data) =>
  writeFileSync(join(folder, name + ".json"), JSON.stringify(data, null, 2) + "\n");
const csv = (name, rows) => {
  const quote = (s) => '"' + String(s ?? "").replaceAll('"', '""') + '"';
  const keys = Object.keys(rows[0]);
  writeFileSync(
    join(folder, name + ".csv"),
    keys.join(",") +
      "\n" +
      rows.map((r) => keys.map((k) => quote(r[k])).join(",")).join("\n") +
      "\n",
  );
};
const series = [],
  coins = [],
  stills = [],
  routes = [],
  results = { ...result, profiles: {} };
for (const [label, sessions] of Object.entries(runs)) {
  const stats = (results.profiles[label] = {});
  const coinRun = sessions.coins,
    first = coinRun.perTick.slice(0, 44);
  const still = (r, t) => sessions[r].frames.find((f) => f.tick === t);
  const settled = still("coins", 305).views;
  const geometry = (p) => ({
    hits: p.hits,
    post: p.post,
    pom: p.pom,
    body: p.body,
    ringAfterPipAndPost: p.ring,
    clearOfPipAndPost: p.clear,
    hud: p.hud,
  });
  for (const row of coinRun.perTick)
    for (const v of ["original", "short"])
      coins.push({
        profile: label,
        tick: row.tick,
        coin: row[v].id,
        variant: v,
        ...geometry(row[v]),
      });
  stats.pickup = {
    improvedTicks: first.filter((r) => r.original.clear < r.short.clear).length,
    lowerPostObstructions: first.filter((r) => r.short.post > 0).length,
    firstPom: first.find((r) => r.original.pom > 0)?.tick,
    firstBody: first.find((r) => r.original.body > 0)?.tick,
    settled: Object.fromEntries(
      Object.entries(settled).map(([k, v]) => [k, { ...geometry(v.pickup), luma: v.pickup.luma }]),
    ),
    last: geometry(first.at(-1).short),
    secondAt305: geometry(settled.original.nextCoin),
    collected: [319, 347],
  };
  const grove = [...sessions.hedge.frames, ...sessions.west.frames].filter((row) => row.key);
  stats.trees = {
    pairs: grove.length,
    landingCellsLost: grove.reduce(
      (n, f) => n + Math.max(0, f.views.held.patch.visible - f.views.trees.patch.visible),
      0,
    ),
    gridChanges: grove.filter(
      (f) => JSON.stringify(f.views.held.patch.grid) !== JSON.stringify(f.views.trees.patch.grid),
    ).length,
    bothInFrame: grove
      .filter((f) => f.landmarks.roots.slice(0, 2).every((p) => p.point.inFrame))
      .map((f) => f.tick),
  };
  for (const [route, run] of Object.entries(sessions)) {
    routes.push({
      profile: label,
      route,
      ticks: run.summary.ticks,
      input: run.summary.digest,
      states: run.summary.stateHash,
      reference: run.controlHash,
      nearPlanes: run.nearChecks,
      maxNodeDifference: run.crossEngine.max,
      health: run.summary.end.health,
      support: run.summary.end.support,
      coins: run.summary.end.coins,
      durableAfterReload: run.summary.reloaded.join(" "),
      textures: run.disposed.textures,
      geometries: run.disposed.geometries,
    });
    for (const f of run.frames.filter((f) => f.key)) {
      const { player, pose, camera } = f.shared;
      for (const [key, v] of Object.entries({
        ...f.views,
        ...(f.native ? { graybox: f.native } : {}),
      })) {
        const patch = v.patch;
        stills.push({
          art: group(route, label),
          profile: label,
          route,
          tick: f.tick,
          moment: shots[route][f.tick],
          variant: key,
          position: [player.x, player.y, player.z].join(" "),
          support: player.support,
          action: player.action,
          pitch: pose.pitch,
          yaw: pose.camYaw,
          eyeDistance: camera.eyeDist,
          inspectedSolid: patch.index,
          grid: patch.samples,
          projected: patch.inFrame,
          clearBeforeHUD: patch.beforeHud,
          clearAfterHUD: patch.visible,
          markerPixels: v.disc?.pixels,
          markerOutsideHUD: v.disc?.outsideHud,
          pipInFrame: v.hero?.inside,
          lowestVertex: v.lowestY,
          terrain: run.terrainHash,
          image: v.file,
          sha256: m.outputs[v.file],
          hud: v.hud,
          hudSha256: m.outputs[v.hud],
        });
      }
    }
    if (!run.contactSeries.length) continue;
    const contact = run.contactSeries.at(-1);
    stats[route] = {
      zeroNative: run.contactSeries.filter((s) => !s.native.outsideHud).map((s) => s.tick),
      zeroStudy: run.contactSeries.filter((s) => !s.held.outsideHud).map((s) => s.tick),
      closest: Math.min(...run.contactSeries.map((s) => s.lens.eyeDist)),
      contactTick: contact.tick,
      atContact: [contact.native.outsideHud, contact.held.outsideHud],
      oneTickBefore: [
        run.contactSeries.at(-2).native.outsideHud,
        run.contactSeries.at(-2).held.outsideHud,
      ],
      crops: run.frames.filter((f) => f.key && !f.views.held.hero.inside).map((f) => f.tick),
    };
    for (const s of run.contactSeries) {
      series.push({
        profile: label,
        route,
        tick: s.tick,
        action: s.pose.action,
        support: s.pose.support,
        cameraDistance: s.lens.eyeDist,
        markerY: s.landing.surfaceY,
        grayboxPixels: s.native.pixels,
        grayboxOutsideHUD: s.native.outsideHud,
        studyPixels: s.held.pixels,
        studyOutsideHUD: s.held.outsideHud,
      });
    }
  }
}
const [, , summit] = runs.desktop.summit.bases;
const decks = m.course.solids;
results.summit = {
  west: summit.west,
  east: summit.east,
  edge: summit.edge,
  overhang: summit.edge - summit.west,
  capOverhang: (12 * 0.012) / 2,
};
results.timber = {
  launch: decks[19].min[2],
  receive: decks[20].max[2],
  stripe: m.course.markers[1].z,
  brakeClearance: traces.timber.find((f) => f.tick === 629).z - decks[20].min[2] - 0.32,
};
json("verification", results);
csv("frames", stills);
csv("coin-samples", coins);
csv("landing-marker", series);
csv("replay-checks", routes);
console.log(result);
