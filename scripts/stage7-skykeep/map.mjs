import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, join, relative } from "node:path";
import { parseCsv } from "../asset-contract-check.mjs";
import { plan } from "./plan.mjs";
import { signed } from "./checks.mjs";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const evidenceDir = join(root, "docs/preproduction/stage7/skykeep");
const load = (f) => readFileSync(join(root, f), "utf8");
const pp = "docs/preproduction/";
const craft = pp + "asset-craft-sheets/data/";
const books = pp + "specimens/";
const sources = {
  camera: "docs/verification/m2-camera-hud-review.md",
  seals: pp + "stage7/skykeep/README.md",
  meadow: books + "meadow-pass/Meadow.pdf",
  moss: books + "moss-study/Moss.pdf",
  air: books + "art-02/evidence/GEOM-MR-V02-airborne-A.png",
  pip: books + "pip-craft/Pip.pdf",
  field: books + "field-study/Starstep.pdf",
  device: "docs/verification/m1-device-matrix.md",
  clips: pp + "pip-v0.3/data/pip-animation-contract.csv",
  pipSpec: books + "pip-craft/README.md",
};
const contract = pp + "STARSTEP-Art-Production-Contract-v0.4.md";
const register = craft + "asset-craft-register.proposed.csv";
const original = pp + "visual-bible-v0.3/data/asset-order.csv";
const index = JSON.parse(load(pp + "index.json")).liveSupplement.shotNamespaces;
const gaps = JSON.parse(load(craft + "m2-inventory-gap-register.proposed.json")).gaps;
const requirement = new Map(
  [...load(contract).matchAll(/^\| (ART\/(?:SK|MR|PIP)-V\d\d)(?: \(new\))? \| (.+) \|$/gm)].map(
    (m) => [m[1], m[2]],
  ),
);
const rows = parseCsv(load(register)).filter((r) => r.stage === "M2");
const group = (id) => id.replace(/(SK-V07)[ab]$/, "$1");
const pickIds = (rs) => rs.map((r) => r.id).sort();
const subcases = index.skykeepPracticeSubcases;
export function makeMap(input = plan) {
  assert.equal(requirement.size, 22);
  assert.equal(new Set(rows.map((r) => r.id)).size, 57);
  assert.deepEqual(
    pickIds(rows),
    pickIds(parseCsv(load(original)).filter((r) => r.stage === "M2")),
  );
  assert.deepEqual(
    pickIds(input),
    [...requirement.keys()].flatMap((id) => (id === "ART/SK-V07" ? subcases : [id])).sort(),
  );
  const expected = new Set(input.map((p) => p.id));
  for (const r of rows)
    for (const shot of r.art_shots.split(/\s+/))
      assert.ok(expected.has(shot), r.id + " has unknown shot " + shot);
  const originalGeom = index.aliases.filter((a) => a.originalCaptured);
  assert.equal(originalGeom.length, 13);
  assert.deepEqual(
    index.aliases.filter((a) => !a.originalCaptured).map((a) => a.geometry),
    ["GEOM/SK-V06"],
  );
  const related = index.aliases.map((a) => ({
    ...a,
    captures: a.originalCaptured
      ? ["640x360", "390x844"].flatMap((size) =>
          ["", "-hud-still", "-hud-moving"].map(
            (suffix) => "GEOM/" + a.geometry.slice(5) + "-" + size + suffix + ".png",
          ),
        )
      : [],
  }));
  const timber = related.find((a) => a.geometry === "GEOM/MR-V06");
  for (const size of ["640x360", "390x844"])
    for (const [pose, stage] of [
      ["MP04", "contact"],
      ["MP00B", "contact"],
      ["Timber-Trail", "braked"],
    ]) {
      for (const name of ["airborne", stage])
        timber.captures.push("GEOM/MR-" + pose + "-" + size + "-hud-" + name + ".png");
    }
  const cases = input.map((p) => {
    const assets = rows.filter((r) => r.art_shots.split(/\s+/).includes(p.id));
    const gapHandles = gaps
      .filter((g) => (g.proof.match(/\b(?:SK|MR|PIP)-V\d\d[ab]?\b/g) ?? []).includes(p.id.slice(4)))
      .map((g) => g.handle);
    assert.ok(assets.length > 0);
    const source = sources[p.source];
    assert.ok(source && existsSync(join(root, source)), p.id + " evidence source");
    return {
      ...p,
      group: group(p.id),
      source,
      requirement: requirement.get(group(p.id)),
      assetIds: assets.map((a) => a.id),
      proposedDeferrals: assets
        .filter((a) => a.proposed_disposition === "defer_or_remove")
        .map((a) => a.id),
      coverageGaps: gapHandles,
      geometry: related.filter((a) => a.relatedArt.includes(p.id)).map((a) => a.geometry),
      productionApproval: "open",
    };
  });
  assert.equal(new Set(cases.flatMap((c) => c.assetIds)).size, 57);
  const groups = [...requirement.keys()].map((id) => ({
    id,
    cases: cases.filter((c) => c.group === id).map((c) => c.id),
  }));
  return {
    schema: 1,
    signedRuntime: signed,
    contract,
    register,
    purpose:
      "Evidence planning and isolated studies. No production approvals. Owner review is separate from capture coverage.",
    protocol:
      "Capture the renderer, profile, SHA, asset hash, viewport, DPR, save and crest state, course, input, pose, camera, tick and known issues. Pair color and grayscale. Record sequences for movement and check low and default profiles where relevant.",
    groups,
    cases,
    geometry: related,
    gaps: gaps.map((g) => ({ handle: g.handle, name: g.name, proof: g.proof, approval: "open" })),
    audioNote:
      "M2-G04 requires separate listening, mute, loop, background/resume, rights and transfer evidence. No screenshot satisfies it.",
  };
}
function csv(records) {
  const quote = (v) => '"' + String(Array.isArray(v) ? v.join(" ") : v).replaceAll('"', '""') + '"';
  return (
    [Object.keys(records[0]), ...records.map((r) => Object.values(r))]
      .map((r) => r.map(quote).join(","))
      .join("\n") + "\n"
  );
}
export function files(map) {
  const result = {};
  result["art-evidence.json"] = JSON.stringify(map, null, 2) + "\n";
  result["art-evidence.csv"] = csv(
    map.cases.map(
      ({
        id,
        group,
        name,
        owner,
        kind,
        note,
        collect,
        source,
        route,
        geometry,
        assetIds,
        proposedDeferrals,
        coverageGaps,
        requirement,
        productionApproval,
      }) => ({
        group,
        id,
        name,
        owner,
        kind,
        note,
        collect,
        source,
        route,
        geometry,
        assetIds,
        proposedDeferrals,
        coverageGaps,
        requirement,
        productionApproval,
      }),
    ),
  );
  result["asset-links.csv"] = csv(
    map.cases.flatMap((c) =>
      c.assetIds.map((id) => {
        const r = rows.find((x) => x.id === id);
        return {
          asset: id,
          group: c.group,
          shot: c.id,
          proposed: r.proposed_disposition,
          assetDecision: r.approval,
          source: r.proposed_source_path,
          runtime: r.proposed_runtime_path,
          acceptance: r.acceptance,
        };
      }),
    ),
  );
  const md = [
    "# M2 art evidence map",
    "",
    "22 groups · 23 separate cases · 57 asset IDs · 5 coverage questions",
    "",
    map.purpose,
    "",
    map.protocol,
    "",
    "The IDs and pass criteria come from [the contract](../../STARSTEP-Art-Production-Contract-v0.4.md). The [live index](../../index.json) defines related camera views. The [register](../../asset-craft-sheets/data/asset-craft-register.proposed.csv) supplies asset links. Lead roles are proposed. A context link supplies staging evidence only. Every production decision remains open.",
    "",
    "Use [the case table](art-evidence.csv) to filter by lead and [the asset links](asset-links.csv) to filter by individual ID. The [JSON map](art-evidence.json) lists every camera filename in the separate GEOM directory of the evidence package.",
  ];
  for (const [section, name] of [
    ["SK", "Skykeep"],
    ["MR", "Meadow Rise"],
    ["PIP", "Pip"],
  ]) {
    md.push("", "## " + name);
    for (const c of map.cases.filter((r) => r.id.startsWith("ART/" + section + "-"))) {
      const target = relative(evidenceDir, join(root, c.source)).replaceAll("\\", "/");
      md.push(
        "",
        "### " + c.id + " · " + c.name,
        "",
        c.requirement,
        "",
        "**[" + c.kind + "](" + target + ")** · " + c.note,
        "",
        "**Next evidence** · " + c.collect + " Lead role — " + c.owner + ".",
        "",
        "- Route or scope — " + c.route,
        "- Related geometry — " +
          (c.geometry.join(", ") || "No direct alias") +
          (c.id === "ART/SK-V05" ? " (written follow-up only)" : ""),
        "- Assets — " + c.assetIds.map((a) => "`" + a + "`").join(", "),
      );
      if (c.proposedDeferrals.length)
        md.push("- Proposed deferrals or removals — " + c.proposedDeferrals.join(", "));
      if (c.coverageGaps.length) md.push("- Open questions — " + c.coverageGaps.join(", "));
    }
  }
  md.push(
    "",
    "## Open coverage questions",
    "",
    ...map.gaps.map((g) => "- **" + g.handle + " · " + g.name + "** — " + g.proof),
    "",
    map.audioNote,
    "",
  );
  result["art-evidence.md"] = md.join("\n");
  return result;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync(evidenceDir, { recursive: true });
  for (const [f, data] of Object.entries(files(makeMap())))
    writeFileSync(join(evidenceDir, f), data);
}
