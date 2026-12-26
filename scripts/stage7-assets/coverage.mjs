import { sharedStage } from "./art-sources.mjs";
import { isDeepStrictEqual as equal } from "node:util";
import { pins } from "./catalog.mjs";

export const keyed = (a, k = "id") => new Map(a.map((r) => [r[k], r]));
export const sameSet = (a, b) =>
  a.length === b.length && new Set(a).size === b.length && a.every((k) => b.includes(k));
export const total = (a) => a.reduce((x, y) => x + y, 0);
const round = (n) => Math.round(n * 1e6) / 1e6;
const xyz = (a) => a.map(round);

// A future lock review must also preserve the approved icon package and its license.
function checkLucideBinding({ provenance, review }, assert) {
  const lock = provenance.find((p) => p.path === "package-lock.json");
  assert(
    review.external?.["library.lucide"]?.files?.includes("package-lock.json") &&
      lock?.lucide?.version === "0.510.0" &&
      lock.lucide.entrySha256 ===
        "061d6f1fe2552967662518aacc1059045a5a7fff43c6beea334ce5b7305757a2",
    "binding",
    "library.lucide",
    "The icon binding requires the reviewed lucide-react 0.510.0 lock entry",
  );
}

export function compareSources(data, assert) {
  const { order, review, entries, csv, referenceAudit } = data;
  assert(
    review.schema === "starstep-stage7-review/v1" &&
      review.geometryRevision === pins.game &&
      review.artRevision === pins.art,
    "revision",
    "review",
    "Wrong review schema, game revision or reference revision",
  );
  for (const f of data.provenance)
    assert(
      f.verified || f.availability === "reference_only",
      "drift",
      f.path,
      "File content differs from its pinned reference",
    );
  checkLucideBinding(data, assert);
  if (referenceAudit)
    assert(
      referenceAudit.verified === referenceAudit.total && referenceAudit.revision === pins.art,
      "drift",
      "art",
      "Art source audit failed",
    );
  assert(
    data.provenance.find((p) => p.path.endsWith("source-order-v0.3.csv"))?.packageSha256 ===
      data.orderHash &&
      equal(order, data.reproduced) &&
      equal(order, data.copy),
    "drift",
    "order",
    "Bible, blueprint and reproduced source rows must agree",
  );
  const shared = order.filter((o) => o.stage === sharedStage),
    m3 = order.filter((o) => o.stage === "M3 after scope lock");
  assert(
    order.length === 63 && shared.length === 57 && m3.length === 6 && keyed(order).size === 63,
    "coverage",
    "order",
    "Expected 57 shared and six M3 IDs once each",
  );
  for (const [name, source, expected, field = "id"] of [
    ["JSON", entries, order],
    ["CSV", csv, order],
    ["shared", review.shared, shared],
    ["M3", review.m3, m3],
    ["gaps", review.gaps, data.gaps, "handle"],
  ]) {
    assert(
      sameSet(
        source.map((r) => r[field]),
        expected.map((o) => o[field]),
      ),
      "coverage",
      name,
      "Duplicate, missing or out-of-scope ID",
    );
  }
  const proposed = keyed(entries),
    sheet = keyed(csv),
    variances = [];
  const extra = " ART/SK-V07b is the timber long-jump pads, not these stairs.";
  for (const original of order) {
    const id = original.id,
      e = proposed.get(id),
      c = sheet.get(id);
    if (!e || !c) continue;
    for (const [k, v] of Object.entries(original)) {
      if (k === "contract" && id === "hero.pip") {
        assert(
          e.contract.includes("v0.3") &&
            e.contract.includes("ART-01") &&
            e.contract.includes("v0.4"),
          "drift",
          id,
          "Use current Pip authority",
        );
      } else assert(e[k] === v, "drift", id, "Archive differs on " + k);
    }
    for (const [field, value] of Object.entries(c)) {
      const json = Array.isArray(e[field]) ? e[field].join(" ") : (e[field] ?? "");
      if (value === json) continue;
      const known = id === "prop.keep.stairs" && field === "acceptance" && json === value + extra;
      assert(known, "drift", id, "Unexpected JSON and CSV difference in " + field);
      variances.push({
        id,
        field,
        csv: value,
        json,
        resolution: known
          ? "Use the JSON clarification. Timber pad proof stays with the deck."
          : "Review needed",
      });
    }
  }
  for (const row of review.m3)
    assert(
      row.disposition === "deferred_M3" &&
        proposed.get(row.id)?.proposed_disposition === "deferred_M3",
      "scope",
      row.id,
      "Historical expansion rows must match their recorded disposition",
    );
  return {
    variances,
    m3: m3.map((o) => ({
      ...o,
      proposed_disposition: "deferred_M3",
      art_shots: proposed.get(o.id)?.art_shots ?? [],
    })),
  };
}

export function placement(data, assert) {
  const courses = keyed(data.freeze.courses.map(({ level }) => level));
  assert(data.freeze.identity.stage === "integrated" && courses.size === 5 &&
    data.freeze.skykeep.seals.length === 16 && courses.get("keep").doors.length === 4,
    "placement", "campaign", "Expected the integrated campaign and all courtyard seals");
  const surfaces = data.blueprints.map((b) => {
    const index = Number(b.candidateSolidIndex),
      box = courses.get(b.course).solids[index];
    const min = xyz(JSON.parse(b.min)),
      max = xyz(JSON.parse(b.max));
    const center = [round((min[0] + max[0]) / 2), max[1], round((min[2] + max[2]) / 2)],
      size = xyz(max.map((x, i) => x - min[i]));
    assert(
      box &&
        !box.move &&
        equal(min, xyz(box.min)) &&
        equal(max, xyz(box.max)) &&
        equal(center, [+b.x, +b.top, +b.z]) &&
        equal(size, [+b.sx, +b.sy, +b.sz]),
      "placement",
      b.id,
      "Signed box, center or dimensions disagree with the blueprint",
    );
    return {
      id: b.id,
      course: b.course,
      index,
      material: b.mat,
      topCenter: center,
      size,
      min,
      max,
      role: b.role,
    };
  });
  assert(
    keyed(surfaces).size === 36 &&
      new Set(surfaces.map((s) => s.course + "-" + s.index)).size === 36 &&
      courses.get("keep").solids.length === 17 &&
      courses.get("meadow").solids.length === 21,
    "placement",
    "surfaces",
    "Expected 15 shared Skykeep boxes, two practice additions and 21 Meadow boxes",
  );
  const supports = keyed(surfaces);
  const plants = data.plants.map((p) => {
    const [x, y, z] = p.position;
    const fits = surfaces.filter(
      (s) =>
        s.course === p.course &&
        s.topCenter[1] === y &&
        x >= s.min[0] &&
        x <= s.max[0] &&
        z >= s.min[2] &&
        z <= s.max[2],
    );
    const shelf = supports.get("M05");
    const west =
      p.course === "meadow" &&
      p.kind === "tree" &&
      y === shelf.topCenter[1] &&
      x < shelf.min[0] &&
      z >= shelf.min[2] &&
      z <= shelf.max[2];
    const edge = fits.some(
      (s) => [s.min[0], s.max[0]].includes(x) || [s.min[2], s.max[2]].includes(z),
    );
    return {
      ...p,
      topMatches: fits.map((s) => s.id),
      westOfM05: west ? round(shelf.min[0] - x) : null,
      review: west
        ? "hold_omission"
        : edge
          ? "edge_review"
          : fits.length
            ? "center_on_top"
            : "check_datum",
    };
  });
  const unsafeTreeOffsets = plants.filter((p) => p.westOfM05).map((p) => p.westOfM05);
  assert(
    plants.length === 17 && equal(unsafeTreeOffsets, [1.5, 1.3]),
    "placement",
    "foliage",
    "Recheck signed planting anchors and proposed M05 omissions",
  );
  const anchors = {};
  for (const name of ["keep", "meadow"]) {
    const { doors, landmarks, returnPortal, checkpoints, markers, cues, enemies, coins, stars } =
      courses.get(name);
    anchors[name] = {
      doors,
      landmarks,
      returnPortal,
      checkpoints,
      markers,
      cues,
      enemies,
      coins,
      stars,
    };
  }
  return { surfaces, plants, unsafeTreeOffsets, anchors, restoration: data.freeze.skykeep.facade };
}

export const sealStates = ["nothing earned", "pending", "durable", "denied save"];

export function proofMatrix(contract) {
  const result = [];
  function add(id, required, group = id) {
    result.push({
      id,
      group,
      required,
      states: id === "ART/SK-V05" ? [...sealStates] : [],
      ids: [],
      gaps: [],
      captures: [],
    });
  }
  for (const match of contract.matchAll(
    /^\| (ART\/(?:SK|MR|PIP)-V\d\d)(?: \(new\))? \| (.*) \|/gm,
  )) {
    const [, id, text] = match;
    if (id === "ART/SK-V07") {
      add(id + "a", "Wall lane. Both contacts, turn, reset and escape. Reject a false wall.", id);
      add(
        id + "b",
        "Optional long jump. Launch, KP05 landing, tree clearance and recovery. Reject misleading edges.",
        id,
      );
    } else add(id, text);
  }
  return result;
}

const budgets = [
  ["initial_kB", "initial.shell", "app_shell_and_dependencies", 1100],
  ["initial_kB", "initial.hero", "hero_model_and_atlas", 350],
  ["initial_kB", "initial.shared", "shared_gameplay_and_surface_assets", 450],
  ["initial_kB", "initial.keep", "keep_unique_assets", 500],
  ["initial_kB", "initial.ui", "ui_fonts_icons", 180],
  ["initial_kB", "initial.audio", "shared_sfx", 120],
  ["initial_kB", "initial.reserve", "unallocated_reserve", 300],
  ["meadow_uncached_kB", "meadow.terrain", "terrain_meshes", 700],
  ["meadow_uncached_kB", "meadow.structures", "structures_meshes", 900],
  ["meadow_uncached_kB", "meadow.foliage", "foliage_meshes", 650],
  ["meadow_uncached_kB", "meadow.props", "props_and_landmarks", 350],
  ["meadow_uncached_kB", "meadow.textures", "course_textures", 750],
  ["meadow_uncached_kB", "area.audio", "course_audio", 300],
  ["meadow_uncached_kB", "meadow.reserve", "reserve", 350],
];
export function allocations(source, assert) {
  for (const phase of ["initial_kB", "meadow_uncached_kB"])
    assert(Object.keys(source[phase]).length === 7, "budget", phase, "Expected seven allocations");
  return budgets.map(([phase, group, line, decimalKB]) => {
    assert(source[phase][line] === decimalKB, "budget", group, "Planning allocation has changed");
    return { phase, group, line, decimalKB };
  });
}
