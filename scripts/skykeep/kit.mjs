// Reconcile the 24 hub rows with a single capture set. This is a technical
// record. It never edits dispositions or asserts rights or owner acceptance.
// node scripts/skykeep/kit.mjs <all> <profile> <tour> <fresh-output>
import { readFileSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import assert from "node:assert/strict";
import { inventoryReport } from "../stage7-assets/inventory.mjs";
import { sealStates } from "../stage7-assets/coverage.mjs";
import { identity, claimOutput, digest } from "./review.mjs";
import { previewOutput } from "../game-build.mjs";

const [all, profile, tour, out, ...extra] = process.argv.slice(2);
assert(out && !extra.length, "Expected the review, profile, tour and output directories");
const id = identity();
function record(dir, file) {
  const data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  assert.equal(data.sha, id.sha, file);
  assert.equal(data.observed, id.observed, file);
  return data;
}
const shots = record(all, "review.json"),
  network = record(profile, "profile.json"),
  movie = record(tour, "tour.json");
assert(shots.passed && network.completed && movie.passed, "Unfinished capture set");
for (const data of [movie, shots]) {
  assert.equal(data.served, id.observed);
  assert.deepEqual(data.errors, []);
}
assert.deepEqual(shots.selected, ["west", "gates", "return", "roof", "practice"]);
const inventory = inventoryReport({ gate: true });
assert(inventory.ok, JSON.stringify(inventory.findings));
const active = inventory.entries.filter(
  (r) =>
    r.supports?.some((s) => /^K(P)?\d\d$/.test(s)) &&
    ["author", "shared_binding", "procedural"].includes(r.approval?.disposition),
);
const sources = {};
const source = (path) => {
  const b = readFileSync(path);
  sources[path] = { sha256: digest(b), bytes: b.length };
  if (id.assets[path])
    assert.equal(
      digest(b.includes(0) ? b : b.toString("utf8").replaceAll("\r\n", "\n")),
      id.assets[path],
      path,
    );
  return path;
};
const runtime = {};
const staticRoot = join(previewOutput(process.cwd()), "static");
for (const [path, file] of Object.entries(network.files)) {
  if (!path.startsWith("/assets/")) continue;
  const bytes = readFileSync(join(staticRoot, path));
  assert.equal(digest(bytes), file.sha256, path);
  const transfers = network.runs.map((run) =>
    run.requests.filter((r) => r.path === path && r.transfer > 0).map((r) => r.transfer),
  );
  assert(
    transfers.every((t) => t.length > 0),
    path,
  );
  runtime[basename(path)] = { ...file, transfers };
}
function asset(re) {
  const matches = Object.keys(runtime).filter((k) => re.test(k));
  assert.equal(matches.length, 1, String(re));
  return matches[0];
}
const js = asset(/^routes-.*\.js$/),
  grass = asset(/^greensward-/),
  rock = asset(/^stonework-/),
  basin = asset(/^basin-/);
const script = readFileSync(join(staticRoot, "assets", js), "utf8");
assert(script.includes("skykeep-turret") && script.includes("roof-socket"));
const terrain = ["terrain.ts", "terrain-paint.ts", "meadow-pass/materials.mjs"];
const stone = [...terrain, "skykeep-opening.ts", "stonework.png", "prompts.json"];
const garden = ["skykeep.ts", "skykeep-paint.ts", "skykeep-garden.ts"];
const paving = ["skykeep-opening.ts", "skykeep-paving.ts"];
const trees = [...terrain, "moss-study/carvings.mjs", "moss-study/atlas.mjs"];
const mapping = {
  "terrain.grass.crown": [
    [...paving, ...terrain, "greensward.png", "prompts.json", "moss-study/landscape.mjs"],
    /^(terrain-(courtyard|sod)|meadow-paving|courtyard-plants)$/,
    [grass, rock],
  ],
  "terrain.soil.skirt": [[...terrain, "moss-study/landscape.mjs"], /^terrain-bank$/],
  "terrain.stone.cap": [stone, /^terrain-(limestone|lookout|roofTile)$/, [rock]],
  "terrain.stone.face": [stone, /^terrain-(masonry|wallContact)$/, [rock]],
  "terrain.wood.deck": [terrain, /^terrain-(pad|padEnd|timber)$/],
  "terrain.wood.support": [terrain, /^terrain-timber$/],
  "prop.keep.wall": [
    [...stone, ...garden],
    /^(terrain-(masonry|limestone)|garden-(patina|coping|ivy-wall))$/,
    [rock],
  ],
  "prop.keep.arch": [garden, /^(gate-|skykeep-arches|garden-(inlay|ivy|coping))/],
  "prop.keep.tower": [
    [...garden, ...stone],
    /^(skykeep-(turret|flagstaff|finial)|garden-coping|terrain-(masonry|limestone))$/,
    [rock],
  ],
  "prop.keep.roof": [stone, /^terrain-(roofTile|masonry)$/, [rock]],
  "prop.keep.stairs": [terrain, /^terrain-(lookout|limestone|masonry|crate|crateTop)$/, [rock]],
  "prop.keep.banner": [garden, /^(skykeep-(pennant|flagstaff|finial)|gate-(meadow|clouds|ember))$/],
  "prop.keep.fountain": [
    [
      ...paving,
      "skykeep.ts",
      "skykeep-spring.ts",
      "skykeep-paint.ts",
      "scripts/skykeep/basin.py",
      "scripts/skykeep/pack.mjs",
    ],
    /^(Basin(Stone|Metal|Enamel)|spring-(water|reflection))$/,
    [basin],
  ],
  "prop.keep.beacon": [garden, /^(restoration-beacon|beacon-core)$/],
  "prop.keep.seal.unlit": [garden, /^(pending-|keep-|meadow-(?!paving)|clouds-|ember-)/],
  "prop.keep.seal.lit": [garden, /^(keep-|meadow-(?!paving)|clouds-|ember-)/],
  "prop.shared.crate": [terrain, /^terrain-(crate|crateTop|timber)$/],
  "prop.shared.post": [["skykeep.ts", "skykeep-paint.ts"], /^roof-(socket|timber)$/],
  "prop.shared.stone.trim": [
    [...stone, ...garden],
    /^(garden-coping|terrain-(limestone|masonry))$/,
    [rock],
  ],
  "prop.meadow.tree.01": [trees, /^orchard-(Tiered|Low)$/],
  "prop.meadow.tree.02": [trees, /^orchard-Narrow$/],
  "prop.meadow.shrub": [trees, /^orchard-Shrub$/],
  "marker.gate": [garden, /^gate-(meadow|clouds|ember)$/],
  "marker.practice": [[...garden, ...paving], /^(practice-marker-|west-leaves)/],
};
function pathFor(name) {
  if (name.startsWith("scripts/")) return name;
  if (name.endsWith(".mjs")) return "docs/preproduction/specimens/" + name;
  if (name.endsWith(".ts")) return "src/game/art/" + name;
  return "docs/preproduction/skykeep-opening/" + name;
}

// Link the original images, rather than a montage, to each review case.
const cases = {};
for (const frame of shots.frames) {
  const { name, label, pair } = frame;
  const tags = [];
  if (name === "west") tags.push("V01", "V06");
  if (name === "gates") tags.push("V04");
  if (name === "return") tags.push(sealStates.includes(label) ? "V05" : "V06");
  if (name === "roof") {
    if (frame.details.tick <= 1920) tags.push("V02");
    tags.push("V03");
  }
  if (name === "practice") {
    if (/^(walls|sameWall)-/.test(label)) tags.push("V07a");
    else if (/^(pads|miss|launchTurn|brakeTurn|pad-tree)/.test(label)) tags.push("V07b");
    else if (label === "tower") tags.push("V03");
    else if (/^(spring|westCoins)/.test(label)) tags.push("V01");
  }
  for (const [file, hash] of Object.entries(pair)) {
    assert.equal(digest(readFileSync(join(all, file))), hash, file);
    for (const tag of tags)
      (cases["ART/SK-" + tag] ??= []).push({
        file,
        sha256: hash,
        ...(tag === "V05" ? { state: label } : {}),
      });
  }
}
assert.equal(Object.keys(cases).length, 8);
const distinct = new Map();
for (const shot of cases["ART/SK-V05"]) {
  if (distinct.has(shot.sha256)) assert.equal(distinct.get(shot.sha256), shot.state);
  distinct.set(shot.sha256, shot.state);
}
assert.deepEqual(new Set(distinct.values()), new Set(sealStates));
const routes = {};
for (const [i, clip] of ["west", "courtyard", "roof", "lookout", "pads", "walls"].entries()) {
  const file = clip + ".webm";
  const hash = digest(readFileSync(join(tour, file)));
  assert.equal(hash, movie.clips.find((c) => c.file === file)?.sha256);
  routes["SK-R0" + (i + 1)] = { file, sha256: hash };
}
const { meshes, geometries } = shots.kit;
const unique = (list) => [...new Set(list)];
const rows = active.map((r) => {
  const [paths, pattern, payloads = []] = mapping[r.id];
  const sourcePaths = unique([
    "src/game/render.ts",
    "src/game/levels.ts",
    ...paths.map(pathFor),
  ]).map(source);
  const batchIds = meshes.flatMap((m, i) => (pattern.test(m.path.at(-1) ?? "") ? [i] : []));
  assert(batchIds.length, "Missing mesh for " + r.id);
  const batches = batchIds.map((i) => meshes[i]);
  const required = r.art_shots.filter((k) => k.startsWith("ART/SK-"));
  for (const shot of required) assert(cases[shot]?.length, "No shot for " + r.id + " " + shot);
  return {
    id: r.id,
    disposition: r.approval.disposition,
    role: r.component,
    discipline: r.discipline,
    assignee: r.assignee,
    supports: r.supports.filter((s) => s.startsWith("K")),
    charge: r.charge,
    sourcePaths,
    runtime: [js, ...payloads],
    bindings: r.targets,
    batches: batchIds,
    batchTriangles: batches.reduce(
      (sum, m) => sum + geometries[m.geometry].triangles * m.instances,
      0,
    ),
    materialSlots: unique(batches.flatMap((m) => m.materials)),
    required,
    otherCoverage: r.art_shots.filter((k) => !k.startsWith("ART/SK-")),
    evidence: r.evidence.validation_status,
    license: r.evidence.license,
    credit: r.evidence.credit,
    rightsRecord: r.evidence.rights_record,
  };
});
assert.equal(rows.length, 24);
assert.deepEqual(new Set(rows.map((r) => r.id)), new Set(Object.keys(mapping)));
const result = {
  sha: id.sha,
  liveArt: id.observed,
  geometry: inventory.geometryRevision,
  reference: inventory.artRevision,
  inventory: source("docs/preproduction/stage7/asset-inventory.json"),
  material: "provisional toon A",
  productionCertified: false,
  provenance: [
    source("docs/preproduction/skykeep-opening/README.md"),
    source("docs/preproduction/specimens/moss-study/README.md"),
    source("docs/preproduction/stage7/owner-decisions.md"),
  ],
  notes: [
    "Technical references for the illustrated Skykeep batch only. Owner, rights, physical phone and cross-course evidence remain separate.",
    "Read each row against the source and runtime tables. One compiled route chunk contains shared, generated and hub artwork. Count each transfer once per actual request, including any duplicate request.",
    "The kit lists mounted geometry and unique material indices at entry. Totals include the full referenced batches, including instances and hidden state alternatives, and must not be summed across rows. Use the frame reports for submitted costs and the return captures for changed finishes.",
    "Null fields are unverified. Binding targets refer to the approved kit. The shrub remains a variant of the hedge source. No disposition or acceptance record was changed.",
  ],
  sources,
  runtime,
  kit: shots.kit,
  rows,
  cases,
  routes,
  reports: {
    review: digest(readFileSync(join(all, "review.json"))),
    network: digest(readFileSync(join(profile, "profile.json"))),
    tour: digest(readFileSync(join(tour, "tour.json"))),
  },
};
const dir = claimOutput(out);
writeFileSync(join(dir, "kit.json"), JSON.stringify(result, null, 2) + "\n");
console.log(
  dir,
  rows.length,
  "rows",
  Object.keys(cases).length,
  "ART cases",
  Object.keys(routes).length,
  "routes",
);
