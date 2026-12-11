#!/usr/bin/env node
// Offline Stage 0 / M2 preproduction asset-contract validator.
// Pure Node built-ins; never writes runtime assets or modifies gameplay state.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

const M2_STAGE = "M2";
const M3_DEFERRED_STAGE = "M3 after scope lock";
const M2_OWNERSHIPS = new Set(["shared", "keep", "meadow", "area"]);
const M3_OWNERSHIPS = new Set(["clouds", "ember"]);

const M2_BUDGET_GROUP_MAP = {
  "initial.hero": ["initial_kB", "hero_model_and_atlas"],
  "initial.shared": ["initial_kB", "shared_gameplay_and_surface_assets"],
  "initial.keep": ["initial_kB", "keep_unique_assets"],
  "initial.ui": ["initial_kB", "ui_fonts_icons"],
  "initial.audio": ["initial_kB", "shared_sfx"],
  "meadow.foliage": ["meadow_uncached_kB", "foliage_meshes"],
  "meadow.structures": ["meadow_uncached_kB", "structures_meshes"],
  "area.audio": ["meadow_uncached_kB", "course_audio"],
};

const INITIAL_CEILING_KB = 3000;
const MEADOW_CEILING_KB = 4000;
const EXPECTED_M2_COUNT = 57;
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

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      if (field.length !== 0) throw new Error("unexpected quote in CSV field");
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error("unterminated quoted CSV field");
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  const records = [];
  for (let r = 1; r < rows.length; r++) {
    if (rows[r].length !== headers.length) {
      throw new Error(`CSV row ${r + 1} has ${rows[r].length} columns, expected ${headers.length}`);
    }
    const obj = {};
    for (let c = 0; c < headers.length; c++) obj[headers[c]] = rows[r][c].trim();
    records.push(obj);
  }
  return records;
}

export function inspectGlbContract(buffer, { pipAsset, pipRig }) {
  const findings = [];
  const add = (location, message) => findings.push({ severity: "error", location, message });

  if (!Buffer.isBuffer(buffer) || buffer.length < 20) {
    add("glb", "invalid or truncated GLB buffer");
    return { ok: false, measurements: null, findings };
  }
  const magic = buffer.readUInt32LE(0);
  const version = buffer.readUInt32LE(4);
  const declaredLength = buffer.readUInt32LE(8);
  if (magic !== 0x46546c67) add("glb", "invalid GLB magic header");
  if (version !== 2) add("glb", `unsupported glTF binary version: ${version}`);
  if (declaredLength !== buffer.length) {
    add("glb", `GLB header length ${declaredLength} does not match file bytes ${buffer.length}`);
  }
  if (findings.length) return { ok: false, measurements: null, findings };

  const chunkLength = buffer.readUInt32LE(12);
  const chunkType = buffer.readUInt32LE(16);
  if (chunkType !== 0x4e4f534a || 20 + chunkLength > buffer.length) {
    add("glb", "missing or truncated glTF JSON chunk");
    return { ok: false, measurements: null, findings };
  }

  let gltf;
  try {
    gltf = JSON.parse(buffer.subarray(20, 20 + chunkLength).toString("utf8"));
  } catch (err) {
    add("glb", `malformed glTF JSON chunk: ${String(err)}`);
    return { ok: false, measurements: null, findings };
  }

  const accessors = Array.isArray(gltf.accessors) ? gltf.accessors : [];
  const meshes = Array.isArray(gltf.meshes) ? gltf.meshes : [];
  let triangles = 0;
  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      const mode = prim.mode ?? 4;
      const countAccessor =
        typeof prim.indices === "number"
          ? accessors[prim.indices]
          : typeof prim.attributes?.POSITION === "number"
            ? accessors[prim.attributes.POSITION]
            : null;
      const count = typeof countAccessor?.count === "number" ? countAccessor.count : 0;
      if (mode === 4) triangles += Math.floor(count / 3);
      else if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2);
    }
  }

  const materials = Array.isArray(gltf.materials) ? gltf.materials.length : 0;
  const nodes = Array.isArray(gltf.nodes) ? gltf.nodes : [];
  const skins = Array.isArray(gltf.skins) ? gltf.skins : [];
  const skinJointIndices = new Set();
  for (const skin of skins) {
    for (const idx of skin.joints ?? []) skinJointIndices.add(idx);
  }
  const jointNames = new Set(
    [...skinJointIndices].map((idx) => nodes[idx]?.name).filter((n) => typeof n === "string" && n.length > 0),
  );
  const requiredJoints = (pipRig?.joints ?? []).map((j) => j.name);
  const missingJoints = requiredJoints.filter((name) => !jointNames.has(name));

  const animations = Array.isArray(gltf.animations) ? gltf.animations : [];
  const clipNames = new Set(animations.map((a) => a?.name).filter((n) => typeof n === "string" && n.length > 0));
  const requiredClips = pipAsset?.required_clips ?? [];
  const missingClips = requiredClips.filter((clip) => !clipNames.has(clip));

  const maxBytes = (pipAsset?.total_ceiling_decimal_kB ?? 350) * 1000;
  if (buffer.length > maxBytes) {
    add("glb/size", `GLB size ${buffer.length} bytes exceeds ${maxBytes}-byte ceiling`);
  }
  const maxTris = pipAsset?.triangles?.ceiling ?? 12000;
  if (triangles > maxTris) {
    add("glb/triangles", `triangle count ${triangles} exceeds ${maxTris} ceiling`);
  }
  const maxMaterials = pipAsset?.material_slots?.ceiling ?? 3;
  if (materials > maxMaterials) {
    add("glb/materials", `material slots ${materials} exceeds ${maxMaterials} ceiling`);
  }
  const expectedJointCount = pipAsset?.joint_count_proposed ?? requiredJoints.length;
  if (jointNames.size !== expectedJointCount || missingJoints.length) {
    add(
      "glb/joints",
      `joint contract mismatch: found ${jointNames.size} named skin joints (expected ${expectedJointCount}); missing required joints: ${missingJoints.join(", ") || "none"}`,
    );
  }
  if (missingClips.length) {
    add("glb/clips", `missing required clips (${missingClips.length}): ${missingClips.join(", ")}`);
  }

  return {
    ok: findings.length === 0,
    measurements: {
      bytes: buffer.length,
      maxBytes,
      triangles,
      maxTriangles: maxTris,
      materials,
      maxMaterials,
      joints: jointNames.size,
      expectedJoints: expectedJointCount,
      missingJoints,
      clips: clipNames.size,
      expectedClips: requiredClips.length,
      missingClips,
    },
    findings,
  };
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
  let m2Count = 0;
  let deferredM3Count = 0;
  let heroRow = null;
  let allM2BudgetGroupsMapped = true;

  for (const [idx, row] of assetRows.entries()) {
    const loc = `asset-order/row/${idx + 2}`;
    for (const col of EXPECTED_CSV_HEADERS) {
      if (!row[col]) add(loc, `blank required column: ${col}`);
    }
    if (seenAssetIds.has(row.id)) add(loc, `duplicate asset id: ${row.id}`);
    seenAssetIds.add(row.id);

    if (row.id === "hero.pip") heroRow = row;

    if (row.stage === M2_STAGE) {
      m2Count++;
      if (!M2_OWNERSHIPS.has(row.ownership)) {
        add(loc, `invalid M2 ownership '${row.ownership}' for ${row.id}`);
      }
      if (row.budget_group === "future" || !(row.budget_group in M2_BUDGET_GROUP_MAP)) {
        allM2BudgetGroupsMapped = false;
        add(loc, `unknown budget_group '${row.budget_group}' for M2 asset ${row.id}`);
      } else if (budgets) {
        const [section, key] = M2_BUDGET_GROUP_MAP[row.budget_group];
        const allowance = budgets[section]?.[key];
        if (typeof allowance !== "number" || !Number.isFinite(allowance) || allowance <= 0) {
          allM2BudgetGroupsMapped = false;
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

  if (m2Count !== EXPECTED_M2_COUNT) {
    add("asset-order", `expected ${EXPECTED_M2_COUNT} M2 asset IDs, got ${m2Count}`);
  }
  if (deferredM3Count !== EXPECTED_M3_COUNT) {
    add("asset-order", `expected ${EXPECTED_M3_COUNT} deferred M3 asset IDs, got ${deferredM3Count}`);
  }
  if (!heroRow) {
    add("asset-order", "missing required M2 entry: hero.pip");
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
      if (heroRow.stage !== M2_STAGE || heroRow.ownership !== "shared" || heroRow.budget_group !== "initial.hero") {
        add("pip/agreement", "hero.pip row in asset-order.csv disagrees with shared initial.hero M2 placement");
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
  const runtimeGlbRel = pipAsset?.runtime_path ?? "public/assets/hero/pip.glb";
  const targetGlb = glbPath ? resolve(glbPath) : rel(runtimeGlbRel);
  let glbInspection;
  if (existsSync(targetGlb)) {
    const measured = inspectGlbContract(readFileSync(targetGlb), { pipAsset, pipRig });
    for (const f of measured.findings) findings.push(f);
    glbInspection = {
      status: "measured",
      path: glbPath ? targetGlb : runtimeGlbRel,
      ok: measured.ok,
      measurements: measured.measurements,
    };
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

  return {
    ok: !findings.some((f) => f.severity === "error"),
    preproductionIndex: indexSummary,
    inventory: {
      totalRows: assetRows.length,
      m2Count,
      deferredM3Count,
      includesHeroPip: Boolean(heroRow && heroRow.stage === M2_STAGE),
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
      allM2BudgetGroupsMapped,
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

function runCli() {
  const args = process.argv.slice(2);
  let rootDir;
  let glbPath = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--root" && args[i + 1]) {
      rootDir = args[++i];
    } else if (args[i] === "--glb" && args[i + 1]) {
      glbPath = args[++i];
    } else {
      throw new Error("Usage: asset-contract-check.mjs [--root <dir>] [--glb <path>]");
    }
  }
  const report = validateAssetContracts({ rootDir, glbPath });
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    runCli();
  } catch (err) {
    console.error(String(err));
    process.exitCode = 1;
  }
}
