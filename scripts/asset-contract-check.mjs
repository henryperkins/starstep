#!/usr/bin/env node
// Offline Stage 0 and Stage 7 asset-contract validator.
// Read-only checks. No game integration or runtime writes.
import { sharedStage } from "./stage7-assets/art-sources.mjs";
import { artLimits } from "./art-contract.mjs";
import { skykeepBudget, skykeepFiles } from "./skykeep/review.mjs";
import { createHash } from "node:crypto";
import { existsSync, globSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { inspectGlbContract } from "./stage7-assets/glb.mjs";
import { checkManifest, digest, repositoryFile } from "./stage7-assets/manifest.mjs";
import { standardReport } from "./stage7-assets/standards.mjs";
import { parseCsv } from "./stage7-assets/csv.mjs";
import { campaignData } from "./build-proof.mjs";
import { inputDigest, lastPass } from "./qa-inputs.mjs";
export { inspectGlbContract, parseCsv };

const EXPECTED_CSV_HEADERS = [
  "id",
  "family",
  "ownership",
  "anchor",
  "contract",
  "budget_group",
  "stage",
  "status",
];


const M3_DEFERRED_STAGE = "M3 after scope lock";
const SHARED_OWNERSHIPS = new Set(["shared", "keep", "meadow", "area"]);
const M3_OWNERSHIPS = new Set(["clouds", "ember"]);

const SHARED_BUDGET_GROUP_MAP = {
  "initial.hero": ["initial_kB", "hero_model_and_atlas"],
  "initial.shared": ["initial_kB", "shared_gameplay_and_surface_assets"],
  "initial.keep": ["initial_kB", "keep_unique_assets"],
  "initial.ui": ["initial_kB", "ui_fonts_icons"],
  "initial.audio": ["initial_kB", "shared_sfx"],
  "meadow.foliage": ["meadow_uncached_kB", "foliage_meshes"],
  "meadow.structures": ["meadow_uncached_kB", "structures_meshes"],
  "area.audio": ["meadow_uncached_kB", "course_audio"],
};

// The signed archive retains its original allocations. Compare its sums
// with current limits without treating the plan as a measured transfer.
const INITIAL_CEILING_KB = artLimits.startup / 1000;
const MEADOW_CEILING_KB = artLimits.course / 1000;
const EXPECTED_SHARED_COUNT = 57;
const EXPECTED_M3_COUNT = 6;
const EXPECTED_COLLIDER_MIN = [-0.32, -0.58, -0.32];
const EXPECTED_COLLIDER_MAX = [0.32, 0.58, 0.32];

function sha256File(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function countFiles(dirPath) {
  let total = 0;
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name);
    if (entry.isDirectory()) total += countFiles(full);
    else if (entry.isFile()) total += 1;
  }
  return total;
}

function sumValues(record) {
  let total = 0;
  for (const value of Object.values(record)) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return Number.NaN;
    total += value;
  }
  return total;
}

function sameNumbers(a, b) {
  return Array.isArray(a) && a.length === b.length && a.every((v, i) => typeof v === "number" && Math.abs(v - b[i]) <= 1e-8);
}

export function validateAssetContracts({ rootDir, glbPath = null, checkArchiveZips = true } = {}) {
  const root = resolve(rootDir ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
  const findings = [];
  const add = (location, message, severity = "error") => findings.push({ severity, location, message });

  const rel = (...parts) => join(root, ...parts);
  const readJson = (location, relativePath) => {
    const full = rel(relativePath);
    if (!existsSync(full)) {
      add(location, `missing required file: ${relativePath}`);
      return null;
    }
    try {
      return JSON.parse(readFileSync(full, "utf8"));
    } catch (err) {
      add(location, `invalid JSON in ${relativePath}: ${String(err)}`);
      return null;
    }
  };

  // 1. Preproduction archive index and provenance checks
  const indexData = readJson("index", "docs/preproduction/index.json");
  const indexSummary = { schema: indexData?.schema ?? null, packages: [] };
  if (indexData) {
    if (indexData.schema !== "starstep-preproduction-index/v1") {
      add("index", `unexpected index schema: ${String(indexData.schema)}`);
    }
    const expectedIds = new Set(["visual-bible-v0.3", "pip-v0.3", "blueprints-v0.3"]);
    const seenIds = new Set();
    for (const pkg of indexData.packages ?? []) {
      seenIds.add(pkg.id);
      if (!/^[0-9a-f]{40}$/.test(pkg.pinnedSourceRevision ?? "")) {
        add(`index/${pkg.id}`, `invalid pinnedSourceRevision: ${String(pkg.pinnedSourceRevision)}`);
      }
      if (!/^[0-9a-f]{64}$/.test(pkg.archive?.sha256 ?? "")) {
        add(`index/${pkg.id}`, `invalid archive sha256: ${String(pkg.archive?.sha256)}`);
      }
      const unpackedFull = rel(pkg.unpackedDir ?? "");
      let actualFiles = null;
      if (!existsSync(unpackedFull)) {
        add(`index/${pkg.id}`, `unpacked directory missing: ${pkg.unpackedDir}`);
      } else {
        actualFiles = countFiles(unpackedFull);
        if (actualFiles !== pkg.fileCount) {
          add(`index/${pkg.id}`, `unpacked file count ${actualFiles} != indexed ${pkg.fileCount}`);
        }
      }
      let zipVerified = null;
      if (checkArchiveZips && pkg.archive?.path) {
        const zipFull = rel(pkg.archive.path);
        if (!existsSync(zipFull)) {
          add(`index/${pkg.id}`, `archive ZIP missing: ${pkg.archive.path}`);
          zipVerified = false;
        } else {
          const actualBytes = statSync(zipFull).size;
          const actualSha = sha256File(zipFull);
          zipVerified = actualBytes === pkg.archive.bytes && actualSha === pkg.archive.sha256;
          if (!zipVerified) {
            add(`index/${pkg.id}`, `archive hash/size mismatch for ${pkg.archive.path}`);
          }
        }
      }
      indexSummary.packages.push({
        id: pkg.id,
        revision: pkg.revision,
        pinnedSourceRevision: pkg.pinnedSourceRevision,
        archiveSha256: pkg.archive?.sha256 ?? null,
        zipVerified,
        fileCount: actualFiles,
      });
    }
    for (const id of expectedIds) {
      if (!seenIds.has(id)) add("index", `missing package entry: ${id}`);
    }
  }

  // 2. Visual Bible asset-order.csv inventory & budget checks
  const assetOrderPath = "docs/preproduction/visual-bible-v0.3/data/asset-order.csv";
  const budgetsPath = "docs/preproduction/visual-bible-v0.3/data/transfer-budgets.proposed.json";
  const artProfilesPath = "docs/preproduction/visual-bible-v0.3/data/art-profiles.proposed.json";
  const pipAssetPath = "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json";
  const pipAnimPath = "docs/preproduction/pip-v0.3/data/pip-animation-contract.csv";
  const pipRigPath = "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json";
  const pipPalettePath = "docs/preproduction/pip-v0.3/data/pip-palette.json";

  const budgets = readJson("budgets", budgetsPath);
  const artProfiles = readJson("art-profiles", artProfilesPath);
  const pipAsset = readJson("pip/asset-order", pipAssetPath);
  const pipRig = readJson("pip/rig", pipRigPath);
  const pipPalette = readJson("pip/palette", pipPalettePath);

  let assetRows = [];
  if (!existsSync(rel(assetOrderPath))) {
    add("asset-order", `missing required file: ${assetOrderPath}`);
  } else {
    try {
      const raw = readFileSync(rel(assetOrderPath), "utf8");
      const firstLine = raw.split(/\r?\n/, 1)[0].trim().split(",");
      if (JSON.stringify(firstLine) !== JSON.stringify(EXPECTED_CSV_HEADERS)) {
        add("asset-order", `unexpected CSV headers: ${firstLine.join(",")}`);
      }
      assetRows = parseCsv(raw);
    } catch (err) {
      add("asset-order", `failed parsing asset-order.csv: ${String(err)}`);
    }
  }

  const seenAssetIds = new Set();
  const byOwnership = {};
  const byBudgetGroup = {};
  const byFamily = {};
  let sharedCount = 0;
  let deferredM3Count = 0;
  let heroRow = null;
  let allSharedBudgetGroupsMapped = true;

  for (const [idx, row] of assetRows.entries()) {
    const loc = `asset-order/row/${idx + 2}`;
    for (const col of EXPECTED_CSV_HEADERS) {
      if (!row[col]) add(loc, `blank required column: ${col}`);
    }
    if (seenAssetIds.has(row.id)) add(loc, `duplicate asset id: ${row.id}`);
    seenAssetIds.add(row.id);

    if (row.id === "hero.pip") heroRow = row;

    if (row.stage === sharedStage) {
      sharedCount++;
      if (!SHARED_OWNERSHIPS.has(row.ownership)) {
        add(loc, `invalid shared ownership '${row.ownership}' for ${row.id}`);
      }
      if (row.budget_group === "future" || !(row.budget_group in SHARED_BUDGET_GROUP_MAP)) {
        allSharedBudgetGroupsMapped = false;
        add(loc, `unknown budget_group '${row.budget_group}' for shared asset ${row.id}`);
      } else if (budgets) {
        const [section, key] = SHARED_BUDGET_GROUP_MAP[row.budget_group];
        const allowance = budgets[section]?.[key];
        if (typeof allowance !== "number" || !Number.isFinite(allowance) || allowance <= 0) {
          allSharedBudgetGroupsMapped = false;
          add(loc, `budget_group '${row.budget_group}' missing positive allowance at ${section}.${key}`);
        }
      }
      byOwnership[row.ownership] = (byOwnership[row.ownership] ?? 0) + 1;
      byBudgetGroup[row.budget_group] = (byBudgetGroup[row.budget_group] ?? 0) + 1;
      byFamily[row.family] = (byFamily[row.family] ?? 0) + 1;
    } else if (row.stage === M3_DEFERRED_STAGE) {
      deferredM3Count++;
      if (!M3_OWNERSHIPS.has(row.ownership)) {
        add(loc, `invalid deferred M3 ownership '${row.ownership}' for ${row.id}`);
      }
      if (row.budget_group !== "future") {
        add(loc, `deferred M3 asset ${row.id} must use budget_group 'future', got '${row.budget_group}'`);
      }
    } else {
      add(loc, `unknown stage '${row.stage}' for ${row.id}`);
    }
  }

  if (sharedCount !== EXPECTED_SHARED_COUNT) {
    add("asset-order", `expected ${EXPECTED_SHARED_COUNT} shared asset IDs, got ${sharedCount}`);
  }
  if (deferredM3Count !== EXPECTED_M3_COUNT) {
    add("asset-order", `expected ${EXPECTED_M3_COUNT} deferred M3 asset IDs, got ${deferredM3Count}`);
  }
  if (!heroRow) {
    add("asset-order", "missing required shared entry: hero.pip");
  }

  // 3. Transfer budgets and art profiles
  let initialTotalKb = null;
  let meadowUncachedTotalKb = null;
  let heroBudgetKb = null;
  if (budgets) {
    initialTotalKb = sumValues(budgets.initial_kB ?? {});
    meadowUncachedTotalKb = sumValues(budgets.meadow_uncached_kB ?? {});
    heroBudgetKb = budgets.initial_kB?.hero_model_and_atlas ?? null;
    if (!Number.isFinite(initialTotalKb) || initialTotalKb > INITIAL_CEILING_KB) {
      add("budgets/initial", `initial transfer sum ${initialTotalKb} kB exceeds initial ceiling ${INITIAL_CEILING_KB} kB`);
    }
    if (!Number.isFinite(meadowUncachedTotalKb) || meadowUncachedTotalKb > MEADOW_CEILING_KB) {
      add(
        "budgets/meadow",
        `meadow uncached transfer sum ${meadowUncachedTotalKb} kB exceeds ceiling ${MEADOW_CEILING_KB} kB`,
      );
    }
  }

  if (artProfiles) {
    for (const key of ["common", "keep", "meadow"]) {
      if (!artProfiles[key] || typeof artProfiles[key] !== "object") {
        add("art-profiles", `missing profile section: ${key}`);
      }
    }
    for (const area of ["keep", "meadow"]) {
      const p = artProfiles[area];
      if (p && !(typeof p.fogNear === "number" && typeof p.fogFar === "number" && p.fogNear > 0 && p.fogNear < p.fogFar)) {
        add(`art-profiles/${area}`, `invalid fog range: ${p.fogNear}..${p.fogFar}`);
      }
    }
  }

  // 4. Visual Bible <-> Pip Character Package agreement
  let pipClipCount = 0;
  let pipJointCount = 0;
  if (pipAsset) {
    if (pipAsset.id !== "hero.pip") {
      add("pip/asset-order", `expected id 'hero.pip', got '${pipAsset.id}'`);
    }
    if (heroRow) {
      if (heroRow.stage !== sharedStage || heroRow.ownership !== "shared" || heroRow.budget_group !== "initial.hero") {
        add("pip/agreement", "hero.pip row in asset-order.csv disagrees with shared initial.hero shared placement");
      }
    }
    const pipBreakdownSum = sumValues(pipAsset.initial_transfer_budget_decimal_kB ?? {});
    if (pipBreakdownSum !== pipAsset.total_ceiling_decimal_kB) {
      add(
        "pip/budget",
        `pip budget breakdown sums to ${pipBreakdownSum} kB != total_ceiling_decimal_kB ${pipAsset.total_ceiling_decimal_kB}`,
      );
    }
    if (heroBudgetKb !== null && pipAsset.total_ceiling_decimal_kB !== heroBudgetKb) {
      add(
        "pip/budget",
        `hero budget mismatch: Pip contract ${pipAsset.total_ceiling_decimal_kB} kB vs Visual Bible ${heroBudgetKb} kB`,
      );
    }
    if (
      !(
        typeof pipAsset.triangles?.target === "number" &&
        typeof pipAsset.triangles?.ceiling === "number" &&
        pipAsset.triangles.target > 0 &&
        pipAsset.triangles.target <= pipAsset.triangles.ceiling
      )
    ) {
      add("pip/triangles", "invalid triangle target/ceiling");
    }
    if (
      !(
        typeof pipAsset.material_slots?.target === "number" &&
        typeof pipAsset.material_slots?.ceiling === "number" &&
        pipAsset.material_slots.target > 0 &&
        pipAsset.material_slots.target <= pipAsset.material_slots.ceiling
      )
    ) {
      add("pip/materials", "invalid material_slots target/ceiling");
    }
    if (typeof pipAsset.bone_weights_max !== "number" || pipAsset.bone_weights_max < 1 || pipAsset.bone_weights_max > 4) {
      add("pip/skinning", `invalid bone_weights_max: ${String(pipAsset.bone_weights_max)}`);
    }

    // Animation CSV 1-to-1 agreement
    if (!existsSync(rel(pipAnimPath))) {
      add("pip/animations", `missing required file: ${pipAnimPath}`);
    } else {
      const animRows = parseCsv(readFileSync(rel(pipAnimPath), "utf8"));
      const csvClips = new Set();
      for (const r of animRows) {
        if (!r.clip) add("pip/animations", "blank clip name in pip-animation-contract.csv");
        if (csvClips.has(r.clip)) add("pip/animations", `duplicate clip in CSV: ${r.clip}`);
        csvClips.add(r.clip);
      }
      const orderClips = new Set(pipAsset.required_clips ?? []);
      pipClipCount = orderClips.size;
      if ((pipAsset.required_clips ?? []).length !== orderClips.size) {
        add("pip/animations", "duplicate clip in pip-asset-order.proposed.json required_clips");
      }
      for (const clip of orderClips) {
        if (!csvClips.has(clip)) add("pip/animations", `required clip missing from animation CSV: ${clip}`);
      }
      for (const clip of csvClips) {
        if (!orderClips.has(clip)) add("pip/animations", `extra clip in animation CSV not in required_clips: ${clip}`);
      }
    }
  }

  if (pipRig) {
    const joints = Array.isArray(pipRig.joints) ? pipRig.joints : [];
    pipJointCount = joints.length;
    if (pipAsset && joints.length !== pipAsset.joint_count_proposed) {
      add(
        "pip/rig",
        `joint count mismatch: rig defines ${joints.length} joints vs asset order ${pipAsset.joint_count_proposed}`,
      );
    }
    const parentByName = new Map();
    let rootCount = 0;
    for (const j of joints) {
      if (!j.name || typeof j.name !== "string") {
        add("pip/rig", "joint missing name");
        continue;
      }
      if (parentByName.has(j.name)) add("pip/rig", `duplicate joint name: ${j.name}`);
      parentByName.set(j.name, j.parent ?? null);
      if (j.parent === null) rootCount++;
    }
    if (rootCount !== 1 || parentByName.get("root") !== null) {
      add("pip/rig", `rig must have exactly one root joint named 'root' (found ${rootCount} roots)`);
    }
    for (const [name, parent] of parentByName.entries()) {
      if (parent !== null && !parentByName.has(parent)) {
        add("pip/rig", `joint '${name}' references unknown parent '${parent}'`);
      }
      // Cycle check
      const visited = new Set([name]);
      let cur = parent;
      while (cur !== null && parentByName.has(cur)) {
        if (visited.has(cur)) {
          add("pip/rig", `joint hierarchy cycle detected involving '${name}' and '${cur}'`);
          break;
        }
        visited.add(cur);
        cur = parentByName.get(cur) ?? null;
      }
    }
    if (!sameNumbers(pipRig.collider?.min, EXPECTED_COLLIDER_MIN) || !sameNumbers(pipRig.collider?.max, EXPECTED_COLLIDER_MAX)) {
      add("pip/rig", "Pip rig collider bounds diverge from authoritative TUNE half extents [0.32, 0.58, 0.32]");
    }
    if (pipRig.sole_y !== -0.58) {
      add("pip/rig", `Pip sole_y ${String(pipRig.sole_y)} diverges from -0.58`);
    }
  }

  if (pipPalette) {
    const colors = pipPalette.colors ?? {};
    for (const [k, hex] of Object.entries(colors)) {
      if (typeof hex !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(hex)) {
        add("pip/palette", `invalid sRGB hex color for '${k}': ${String(hex)}`);
      }
    }
    for (const band of pipPalette.tail_bands_base_to_tip ?? []) {
      if (!(band in colors)) add("pip/palette", `tail band '${band}' missing from palette colors`);
    }
  }

  // 5. Cross-archive reference sync checks
  const bpAssetCopy = "docs/preproduction/blueprints-v0.3/references/visual-bible-asset-order-v0.3.csv";
  const bpBudgetCopy = "docs/preproduction/blueprints-v0.3/references/visual-bible-transfer-budgets-v0.3.json";
  let assetOrderCopyMatches = false;
  let transferBudgetsCopyMatches = false;
  if (existsSync(rel(assetOrderPath)) && existsSync(rel(bpAssetCopy))) {
    assetOrderCopyMatches = sha256File(rel(assetOrderPath)) === sha256File(rel(bpAssetCopy));
    if (!assetOrderCopyMatches) add("cross-archive", "Blueprints reference copy of asset-order.csv drifted from Visual Bible");
  } else {
    add("cross-archive", `missing cross-archive reference: ${bpAssetCopy}`);
  }
  if (existsSync(rel(budgetsPath)) && existsSync(rel(bpBudgetCopy))) {
    transferBudgetsCopyMatches = sha256File(rel(budgetsPath)) === sha256File(rel(bpBudgetCopy));
    if (!transferBudgetsCopyMatches) {
      add("cross-archive", "Blueprints reference copy of transfer-budgets.proposed.json drifted from Visual Bible");
    }
  } else {
    add("cross-archive", `missing cross-archive reference: ${bpBudgetCopy}`);
  }

  // 6. Optional authored GLB measurement (Stage 7 measurable; Stage 0 reports not_authored_yet)
  const glbInspection = measureHero({ pipAsset, pipRig, glbPath, rel, findings, add });

  return {
    ok: !findings.some((f) => f.severity === "error"),
    preproductionIndex: indexSummary,
    inventory: {
      totalRows: assetRows.length,
      sharedCount,
      deferredM3Count,
      includesHeroPip: Boolean(heroRow && heroRow.stage === sharedStage),
      byOwnership,
      byBudgetGroup,
      byFamily,
    },
    budgets: {
      initialTotalKb,
      initialCeilingKb: INITIAL_CEILING_KB,
      meadowUncachedTotalKb,
      meadowCeilingKb: MEADOW_CEILING_KB,
      heroBudgetKb,
      allSharedBudgetGroupsMapped,
    },
    pipAgreement: pipAsset
      ? {
          id: pipAsset.id,
          runtimePath: pipAsset.runtime_path,
          budgetKb: pipAsset.total_ceiling_decimal_kB,
          jointCount: pipJointCount,
          clipCount: pipClipCount,
          colliderHalfExtents: [0.32, 0.58, 0.32],
          soleY: pipRig?.sole_y ?? null,
          triangles: { target: pipAsset.triangles?.target ?? null, ceiling: pipAsset.triangles?.ceiling ?? null },
          materialSlots: { target: pipAsset.material_slots?.target ?? null, ceiling: pipAsset.material_slots?.ceiling ?? null },
        }
      : null,
    crossArchiveSync: {
      assetOrderCopyMatches,
      transferBudgetsCopyMatches,
    },
    glbInspection,
    findings,
  };
}

function measureHero({ pipAsset, pipRig, glbPath, rel, findings, add }) {
  const runtimeGlbRel = pipAsset?.runtime_path ?? "public/assets/hero/pip.glb";
  const targetGlb = glbPath ? resolve(glbPath) : rel(runtimeGlbRel);
  let glbInspection;
  if (existsSync(targetGlb)) {
    try {
      const bytes = readFileSync(targetGlb);
      const measured = inspectGlbContract(bytes, { pipAsset, pipRig });
      for (const f of measured.findings) findings.push(f);
      glbInspection = {
        status: "measured",
        path: glbPath ? targetGlb : runtimeGlbRel,
        sha256: digest(bytes),
        ok: measured.ok,
        measurements: measured.measurements,
      };
    } catch (error) {
      add("glb", "Cannot read the GLB. " + error.message);
      glbInspection = { status: "unreadable", path: targetGlb, ok: false, measurements: null };
    }
  } else if (glbPath) {
    add("glb", `explicitly requested GLB not found: ${glbPath}`);
    glbInspection = { status: "missing", path: targetGlb, ok: false, measurements: null };
  } else {
    glbInspection = {
      status: "not_authored_yet",
      path: runtimeGlbRel,
      note: "GLB size, triangle count, joints, clips, and materials become measurable once the authored file exists in Stage 7.",
      measurements: null,
    };
  }

  return glbInspection;
}

// This path reads only the actor contract and its actual delivery. No historical inventory.
function technicalReport(root) {
  const findings = [];
  const read = file => JSON.parse(readFileSync(join(root, "docs/preproduction/pip-v0.3/data", file)));
  const pipAsset = read("pip-asset-order.proposed.json");
  const pipRig = read("pip-rig-targets.proposed.json");
  if (pipAsset.id !== "hero.pip" || pipAsset.runtime_path !== "public/assets/hero/pip.glb" ||
      pipAsset.total_ceiling_decimal_kB !== artLimits.pip / 1000 || pipAsset.triangles.ceiling !== 12000 ||
      pipAsset.material_slots.ceiling !== 3) throw Error("Incorrect Pip asset contract");
  const add = (code, message) => findings.push({ severity: "error", location: "hero", code, message });
  const glbInspection = measureHero({ pipAsset, pipRig, rel: path => join(root, path), findings, add });
  return { glbInspection, findings };
}

// Static preflight only. Actual loader, fallback, rights and owner sign-off stay distinct.
export async function validateAssetImport({ production = false, technical = false, manifestPath = null, reviewPath = null, ...args } = {}) {
  const root = resolve(args.rootDir ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
  if (technical && (production || reviewPath || args.glbPath))
    throw Error("Technical checks require the current runtime actor and no review options");
  const strict = production || technical;
  const report = technical ? technicalReport(root) : validateAssetContracts(args);
  const glb = report.glbInspection;
  const glbPath = resolve(root, glb.path);
  const add = (code, message) => report.findings.push({ severity: "error", code, location: "import", message });
  report.mode = technical ? "technical" : production ? "production_preflight" : "preparation";
  report.productionCertified = false;
  let ownerApproval;
  if (production || reviewPath) {
    const { inventoryReport } = await import("./stage7-assets/inventory.mjs");
    const { ok, summary, variances, entries, findings } = inventoryReport({ root, reviewPath, gate: production, checkArchives: args.checkArchiveZips });
    report.stage7 = { ok, summary, variances };
    report.findings.push(...findings);
    if (production) ownerApproval = entries?.find((e) => e.id === "hero.pip")?.approval;
  }
  if (production && (ownerApproval?.status !== "approved" || ownerApproval.disposition !== "author")) {
    add("approval", "Production preflight needs an approved author disposition for hero.pip in the live inventory.");
  }
  if (glb.status === "measured") {
    try {
      const bytes = readFileSync(glbPath);
      if (digest(bytes) !== glb.sha256) throw new Error("GLB changed during validation");
      glb.standards = await standardReport(bytes);
      if (glb.standards.status === "failed" || (strict && glb.standards.status !== "passed")) {
        add("standards", glb.standards.note ?? "Khronos validation failed. See glbInspection.standards.messages.");
        glb.ok = false;
      }
      if (strict && ["test-only", "specimen", "proxy"].includes(glb.measurements?.purpose)) {
        add("specimen", "A diagnostic or reference GLB cannot serve as the production hero.");
      }
    } catch (error) {
      add("reference", error.message);
      glb.ok = false;
    }
  } else if (strict || manifestPath) {
    add("required", "A production receipt requires an authored hero.pip GLB.");
  }
  if (manifestPath) {
    try {
      const pipAsset = JSON.parse(readFileSync(join(root, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json")));
      const result = checkManifest({ root, manifestPath, glbPath, pipAsset, ownerApproval, technical });
      report.manifest = result;
      if (strict) {
        const module = pathToFileURL(join(root, "src/game/art/production-hero.ts"));
        module.search = digest(readFileSync(module));
        const { productionHero } = await import(module.href);
        if (productionHero.url !== "/assets/hero/pip.glb" || productionHero.sha256 !== glb.sha256 ||
            productionHero.bytes !== result.rawBytes || productionHero.width !== glb.measurements?.textures?.[0]?.width) add("identity", "Runtime Pip binding differs from the inspected model.");
      }
      report.findings.push(...result.findings);
      if (result.runtimeSha256 && result.runtimeSha256 !== glb.sha256) add("hash", "Runtime differs from inspected GLB.");
    } catch (error) {
      add("manifest", error.message);
    }
  } else if (strict) {
    add("manifest", "Supply --manifest with review, provenance, raw bytes and measured network evidence.");
  }
  report.ok = !report.findings.some((f) => f.severity === "error");
  return report;
}

// Reuse only locally validated technical imports. Re-read all named sources,
// rights evidence and validator inputs. Release reviews always run independently.
export async function technicalImport(root) {
  const manifest = "qa/pip-import.json";
  const options = { rootDir: root, technical: true, manifestPath: join(root, manifest) };
  let cache;
  try {
    const receipt = JSON.parse(readFileSync(options.manifestPath));
    const files = [receipt.runtime, receipt.rights.record, ...receipt.sources].map(ref => {
      repositoryFile(root, ref.path);
      return ref.path;
    });
    const tools = resolve(import.meta.dirname, "..");
    cache = lastPass(root, "pip", () => inputDigest(root, [
      manifest, ...files, "src/game/art/production-hero.ts", "docs/preproduction/pip-v0.3/data",
    ], inputDigest(tools, ["scripts/asset-contract-check.mjs", "scripts/art-contract.mjs", "scripts/qa-inputs.mjs",
      "node_modules/three/package.json", "node_modules/three/build",
      ...["glb", "manifest", "standards", "binary", "textures", "skeleton", "geometry", "tracks"]
        .map(name => "scripts/stage7-assets/" + name + ".mjs"), "scripts/stage7-assets/node_modules"])));
  } catch { /* A missing or malformed input needs a fresh structured diagnostic. */ }
  if (cache?.hit) return { ...cache.hit, reused: true };
  const result = await validateAssetImport(options);
  if (result.ok) cache?.save(result);
  return result;
}

async function checkModels(report, root) {
  const list = () => globSync(["src/game/**/*.{glb,gltf}", "public/**/*.{glb,gltf}"], { cwd: root })
    .map(file => file.replaceAll("\\", "/")).filter(file => file !== "public/assets/hero/pip.glb").sort();
  const models = list();
  // A glob alone would silently accept a deleted model. Check live bindings too.
  const story = readFileSync(join(root, "src/game/story/files.ts"), "utf8");
  const required = [...campaignData(root).paths.filter(path => /\.gl(?:b|tf)$/.test(path)),
    ...Array.from(story.matchAll(/["\x27]\.\/(models\/[^"\x27?]+\.gl(?:b|tf))\?url["\x27]/g), m => "src/game/story/" + m[1])];
  for (const path of required) if (!models.includes(path)) {
    report.ok = false;
    report.findings.push({ severity: "error", code: "required", location: path, message: "Missing bound model" });
  }
  const cache = lastPass(root, "models", () => inputDigest(root, list(), inputDigest(resolve(import.meta.dirname, ".."),
    ["scripts/asset-contract-check.mjs", "scripts/qa-inputs.mjs", "scripts/stage7-assets/standards.mjs", "scripts/stage7-assets/node_modules"])));
  if (cache.hit) return { items: cache.hit, reused: true };
  const items = [];
  for (const path of models) {
    const bytes = readFileSync(join(root, path));
    const check = await standardReport(bytes, path.endsWith(".gltf") ? "gltf" : "glb");
    items.push({ path, sha256: digest(bytes), ...check });
    if (check.status !== "passed") {
      report.ok = false;
      report.findings.push({ severity: "error", code: "standards", location: path, message: "Invalid glTF model or unavailable validator" });
    }
  }
  if (report.ok) cache.save(items);
  return { items };
}

async function runCli() {
  const args = process.argv.slice(2);
  let rootDir;
  let glbPath = null;
  let production = false;
  let technical = false;
  let models = false;
  let manifestPath = null;
  let reviewPath = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--root" && args[i + 1]) {
      rootDir = args[++i];
    } else if (args[i] === "--glb" && args[i + 1]) {
      glbPath = args[++i];
    } else if (args[i] === "--manifest" && args[i + 1]) {
      manifestPath = args[++i];
    } else if (args[i] === "--review" && args[i + 1]) {
      reviewPath = args[++i];
    } else if (args[i] === "--models") {
      models = true;
    } else if (args[i] === "--technical") {
      technical = true;
    } else if (args[i] === "--production") {
      production = true;
    } else {
      throw new Error("Usage: asset-contract-check.mjs [--root <dir>] [--review <path>] [--glb <path>] [--manifest <path>] [--technical [--models] | --production]");
    }
  }
  const root = resolve(rootDir ?? join(import.meta.dirname, ".."));
  if (models && !technical) throw Error("--models requires --technical");
  const report = technical && !production && !glbPath && !reviewPath && manifestPath && resolve(manifestPath) === join(root, "qa/pip-import.json")
    ? await technicalImport(root)
    : await validateAssetImport({ rootDir, glbPath, production, technical, manifestPath, reviewPath });
  if (models) {
    // Always count image and model exports, even on Pip and model cache hits.
    report.skykeepArtBytes = skykeepBudget(skykeepFiles(join(root, "src/game/art")));
    report.models = await checkModels(report, root);
  }
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    await runCli();
  } catch (err) {
    console.error(String(err));
    process.exitCode = 1;
  }
}
