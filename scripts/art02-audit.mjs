/**
 * Independent MR-KF02 audit against the live candidate modules.
 * Writes a JSON report. Does not change gameplay geometry.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEVELS } from "../src/game/levels.ts";
import { TUNE } from "../src/game/sim.ts";
import { clipView, visualSolidBoxes } from "../src/game/view-clip.ts";
import { buildPip, parseSpecimenObj } from "../docs/preproduction/specimens/art-02/source/build-pip.mjs";
import { checkPipExports } from "./art02-mesh.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs/preproduction/specimens/art-02/evidence");
mkdirSync(outDir, { recursive: true });

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = [];
    let current = "";
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === "," && !quoted) {
        cells.push(current);
        current = "";
      } else current += ch;
    }
    cells.push(current);
    return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""]));
  });
}

function almost(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

function vecAlmost(a, b, eps = 1e-6) {
  return a.length === b.length && a.every((value, index) => almost(value, b[index], eps));
}

const blobs = ["src/game/levels.ts", "src/game/sim.ts", "src/game/render.ts", "src/game/view-clip.ts", "src/game/course-rules.ts"];
const blobCompare = blobs.map((path) => {
  const head = git(["rev-parse", `HEAD:${path}`]);
  const base = git(["rev-parse", `397e2d2:${path}`]);
  const workingTree = git(["hash-object", path]);
  return { path, head, workingTree, baseline397e2d2: base, identical: workingTree === head && head === base };
});

const meadow = LEVELS.meadow.solids.map((solid, index) => ({
  index,
  mat: solid.mat,
  min: solid.min,
  max: solid.max,
}));
const ids = ["M00", "M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10", "M11", "M12", "M13", "M14", "MP00", "MP00B", "MP01", "MP02", "MP03", "MP04"];
if (meadow.length !== 21 || ids.length !== 21) throw new Error(`expected 21 meadow solids, found ${meadow.length}`);

const auditArgs = process.argv.slice(2);
const checkOnly = auditArgs.includes("--check");
const studyPaths = auditArgs.filter((arg) => arg !== "--check");
assert.ok(studyPaths.length <= 1, "usage: art02-audit.mjs [--check] [MR-KF02 solids.csv]");
const kf02Path = studyPaths[0] ?? join(outDir, "MR-KF02-solids.csv");
const kf02Bytes = readFileSync(kf02Path);
const kf02Sha256 = createHash("sha256").update(kf02Bytes).digest("hex");
assert.equal(kf02Sha256, "1656d8800f49315dcc34132f0537464f09ae6d1e21df6d5aeb9c1b52546fe235", "MR-KF02 package input changed");
const kf02 = parseCsv(kf02Bytes.toString("utf8"));
const archived = parseCsv(readFileSync(join(root, "docs/preproduction/blueprints-v0.3/data/meadow-solids.csv"), "utf8"));
const solidFindings = meadow.map((solid, index) => {
  const id = ids[index];
  const kf = kf02.find((row) => row.id === id);
  const arch = archived.find((row) => row.id === id);
  const kfMin = kf ? kf.minX !== undefined ? [Number(kf.minX), Number(kf.minY), Number(kf.minZ)] : null : null;
  const kfMax = kf ? [Number(kf.maxX), Number(kf.maxY), Number(kf.maxZ)] : null;
  const archMin = arch ? JSON.parse(arch.min) : null;
  const archMax = arch ? JSON.parse(arch.max) : null;
  return {
    id,
    index,
    mat: solid.mat,
    min: solid.min,
    max: solid.max,
    matchesKf02: Boolean(kfMin && kfMax && vecAlmost(solid.min, kfMin) && vecAlmost(solid.max, kfMax)),
    matchesArchivedSchedule: Boolean(archMin && archMax && vecAlmost(solid.min, archMin, 1e-9) && vecAlmost(solid.max, archMax, 1e-9) && arch.mat === solid.mat),
    archivedStatus: arch?.status ?? null,
  };
});

const mp03 = meadow[19];
const mp04 = meadow[20];
const mp00 = meadow[15];
const mp00b = meadow[16];
const stripe = LEVELS.meadow.props.filter((prop) => prop.k === "marker" && prop.kind === "stripe");
const launchStripe = stripe.find((prop) => prop.z === 9.84);
const stripeZ = launchStripe ? [launchStripe.z - 0.06, launchStripe.z + 0.06] : null;
const stripePastEdge = stripeZ ? {
  edgeZ: mp03.min[2],
  stripeMinZ: stripeZ[0],
  stripeMaxZ: stripeZ[1],
  centerPastEdge: mp03.min[2] - launchStripe.z,
  paintedSpanInGap: Math.min(mp03.min[2], stripeZ[1]) - stripeZ[0],
  bodyExtendsIntoGap: stripeZ[0] < mp03.min[2] - 1e-9,
} : null;

function desiredEye(pos, yaw, pitch) {
  const look = { x: pos.x, y: pos.y + 0.42, z: pos.z };
  const horiz = 5.7 * Math.cos(pitch);
  const vert = 5.7 * Math.sin(pitch);
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const desired = { x: look.x - fx * horiz, y: look.y + vert, z: look.z - fz * horiz };
  return { look, desired };
}

function project(point, eye, look, fovDeg, width, height) {
  const forward = {
    x: look.x - eye.x,
    y: look.y - eye.y,
    z: look.z - eye.z,
  };
  const fl = Math.hypot(forward.x, forward.y, forward.z);
  forward.x /= fl;
  forward.y /= fl;
  forward.z /= fl;
  const upRef = { x: 0, y: 1, z: 0 };
  const right = {
    x: forward.y * upRef.z - forward.z * upRef.y,
    y: forward.z * upRef.x - forward.x * upRef.z,
    z: forward.x * upRef.y - forward.y * upRef.x,
  };
  const rl = Math.hypot(right.x, right.y, right.z);
  right.x /= rl;
  right.y /= rl;
  right.z /= rl;
  const up = {
    x: right.y * forward.z - right.z * forward.y,
    y: right.z * forward.x - right.x * forward.z,
    z: right.x * forward.y - right.y * forward.x,
  };
  const rel = { x: point.x - eye.x, y: point.y - eye.y, z: point.z - eye.z };
  const x = rel.x * right.x + rel.y * right.y + rel.z * right.z;
  const y = rel.x * up.x + rel.y * up.y + rel.z * up.z;
  const z = rel.x * forward.x + rel.y * forward.y + rel.z * forward.z;
  const focal = height / (2 * Math.tan((fovDeg * Math.PI) / 360));
  return { x: width / 2 + (x / z) * focal, y: height / 2 - (y / z) * focal, z };
}

const boxes = visualSolidBoxes(meadow.map((solid) => ({ ...solid, min: solid.min, max: solid.max, ox: 0, oy: 0, oz: 0 })));
const views = [
  { id: "entry", width: 1920, height: 1080, pos: { x: 0, y: 0.58, z: 18 } },
  { id: "portrait", width: 390, height: 844, pos: { x: 0, y: 0.58, z: 18 } },
  { id: "timber", width: 1920, height: 1080, pos: { x: 15.3, y: 2.83, z: 11 } },
].map((view) => {
  const { look, desired } = desiredEye(view.pos, 0, 0.32);
  const frustum = { fovDeg: 52, aspect: view.width / view.height, near: 0.12, pad: 0.03 };
  const clipped = clipView(look, desired, boxes, frustum);
  const delta = Math.hypot(clipped.x - desired.x, clipped.y - desired.y, clipped.z - desired.z);
  return { ...view, look, desired, clipped, unclipped: delta < 1e-4, distance: Math.hypot(clipped.x - look.x, clipped.y - look.y, clipped.z - look.z) };
});

const entry = views[0];
const portrait = views[1];
const anchors = {
  firstTerraceTop: { x: 0, y: 1.05, z: -2 },
  packageFirstSafeTarget: { x: 0, y: 1.11, z: -2 },
  summit: { x: 0, y: 5.1, z: -17.2 },
  me1: { x: 3.2, y: 0.36, z: 9 },
  coinM1: { x: 0, y: 1, z: 16 },
  post: { x: 0, y: 0.45, z: 16.2 },
};
const framing = {};
for (const [name, point] of Object.entries(anchors)) {
  framing[name] = {
    desktop: project(point, entry.clipped, entry.look, 52, 1920, 1080),
    portrait: project(point, portrait.clipped, portrait.look, 52, 390, 844),
  };
}

const stars = LEVELS.meadow.stars.map((star) => {
  const reds = star.reds ?? 0;
  const fresh = { mastery: false, redCount: 0, got: false, found: false };
  const revealed = !star.requiresMastery || fresh.mastery || fresh.got;
  const mesh = revealed && !fresh.got && (reds === 0 || fresh.redCount >= reds);
  return { id: star.id, requiresMastery: Boolean(star.requiresMastery), reds, freshMesh: mesh, freshRing: revealed };
});

const pip = buildPip();
assert.deepEqual(pip.problems, []);
const capture = JSON.parse(readFileSync(join(outDir, "specimen-report.json"), "utf8"));
const captureCommit = git(["rev-parse", "--verify", `${capture.commit}^{commit}`]);
assert.equal(captureCommit, capture.commit, "capture base must be a full commit SHA");
try {
  git(["merge-base", "--is-ancestor", captureCommit, "HEAD"]);
} catch {
  throw new Error("capture base must be an ancestor of the current HEAD");
}
for (const row of blobCompare) {
  const capturedBlob = git(["rev-parse", `${captureCommit}:${row.path}`]);
  assert.equal(row.head, capturedBlob, `${row.path} at HEAD differs from the capture base`);
  assert.equal(row.workingTree, capturedBlob, `${row.path} in the working tree differs from the capture base`);
}
function checkedFile(path, expected) {
  const bytes = readFileSync(path);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, path);
  return bytes;
}
const sourceDir = join(outDir, "../source");
checkedFile(join(sourceDir, "build-pip.mjs"), capture.hashes.generator);
checkedFile(join(root, "src/specimen/art02-mount.ts"), capture.hashes.harness);
checkedFile(join(sourceDir, "pip-specimen.mtl"), capture.hashes.mtl);
const obj = checkedFile(join(sourceDir, "pip-specimen.obj"), capture.hashes.obj);
const glb = checkedFile(join(outDir, "../export/pip-specimen.glb"), capture.hashes.glb);
const exportCheck = await checkPipExports(parseSpecimenObj(obj.toString("utf8")), glb);
const reviewed = join(outDir, "reviewed-f0d9ede");
const original = JSON.parse(readFileSync(join(reviewed, "framing.json"), "utf8"));
for (const [name, hash] of Object.entries(original.frames)) checkedFile(join(reviewed, name), hash);

const { halfX, halfY } = TUNE;
assert.deepEqual([halfX, halfY, halfX], pip.datum.runtimeAabbHalf);
const gap = meadow[7].min[1] - meadow[0].max[1];
const walls = capture.desktop.shots.filter((shot) => shot.id.startsWith("near-wall-"));
assert.equal(walls.length, 2);
for (const { wallClearance } of walls) {
  assert.ok(almost(wallClearance.sleevePenetration, 0.05, 1e-6));
  assert.ok(wallClearance.tailSeparation >= 0.232 - 1e-6);
}
const clearance = {
  visualSize: pip.bodyBounds.size,
  aabbSize: [2 * halfX, 2 * halfY, 2 * halfX],
  sideOverhang: pip.bodyBounds.size[0] / 2 - halfX,
  heightAboveAabb: pip.bodyBounds.max[1] - halfY,
  forwardOfAabb: pip.bodyBounds.max[2] - halfX,
  rearOfAabb: -halfX - pip.bodyBounds.min[2],
  m01: walls[0].wallClearance,
  m07UndersideGap: gap,
  aabbDoesNotFitUnderM07: 2 * halfY > gap,
  visualDoesNotFitUnderM07: pip.bodyBounds.size[1] > gap,
};

const ancestor = (rev) => {
  try {
    git(["merge-base", "--is-ancestor", rev, "HEAD"]);
    return true;
  } catch {
    return false;
  }
};

const report = {
  status: "Revised Pip awaits owner review. ART-02 hardware comparison pending. D8 open. M2 incomplete.",
  head: git(["rev-parse", "HEAD"]),
  captureBase: captureCommit,
  headMatchesCapture: captureCommit === git(["rev-parse", "HEAD"]),
  captureScope: "Historical capture base is an ancestor. The five gameplay modules and recorded specimen hashes match; other transitive dependencies and corrected PNG bytes at capture are not independently established.",
  mrKf02InputSha256: kf02Sha256,
  branch: git(["rev-parse", "--abbrev-ref", "HEAD"]),
  baseline: "397e2d28dd23b2fdb40f33bd332549712b45886a",
  gameBlobsMatchBaseline: blobCompare.every((row) => row.identical),
  blobCompare,
  stage6ImplementationOnHead: ancestor("2ffdf5b"),
  stage6Tip: "2ffdf5b is henryperkins-glowing-sniffle; a36eb82 is the later graybox branch tip and is not required to be an ancestor",
  stage6GrayboxAncestor: ancestor("a36eb82"),
  solidCount: meadow.length,
  solidsAgreeWithKf02: solidFindings.every((row) => row.matchesKf02),
  solidsAgreeWithArchivedSchedule: solidFindings.every((row) => row.matchesArchivedSchedule),
  solidFindings,
  annex: { mp00, mp00b, seamX: mp00.min[0] },
  launchDeck: { id: "MP03", min: mp03.min, max: mp03.max },
  landingDeck: { id: "MP04", min: mp04.min, max: mp04.max, gapFromMp03: mp03.min[2] - mp04.max[2] },
  catchApron: { id: "MP00B", min: mp00b.min, max: mp00b.max },
  launchStripe: { prop: launchStripe, stripePastEdge, disposition: "Keep z=9.84. Reopen only for human graybox evidence of false footing or late-jump timing." },
  camera: views,
  framing,
  rewardsFresh: {
    stars,
    returnPortal: false,
    note: "Fresh sim: meadow-reds mesh hidden and ring shown; mastery crest and ring hidden; return portal hidden; summit crest shown.",
  },
  pip: {
    hashes: capture.hashes,
    exportCheck,
    mrKf02ForwardMaxZ: 0.37211901729331276,
    scheduledMuzzleFrontZ: 0.358,
    specimenForwardMaxZ: pip.bodyBounds.max[2],
    specimenBounds: pip.bodyBounds,
    problems: pip.problems,
    disposition: "Outward faces, continuous tail seated at pelvis and muzzle within the scheduled limit. ART-01 designation pending owner review.",
  },
  clearance,
  gameplayGeometryChanged: !blobCompare[0].identical,
};

if (!checkOnly) writeFileSync(join(outDir, "audit.json"), `${JSON.stringify(report, null, 2)}\n`);
const digest = createHash("sha256").update(JSON.stringify(report.solidFindings)).digest("hex");
console.log(JSON.stringify({
  captureBase: captureCommit,
  headMatchesCapture: report.headMatchesCapture,
  historicalScope: report.captureScope,
  mrKf02InputSha256: kf02Sha256,
  solidsAgreeWithKf02: report.solidsAgreeWithKf02,
  solidsAgreeWithArchivedSchedule: report.solidsAgreeWithArchivedSchedule,
  gameBlobsMatchBaseline: report.gameBlobsMatchBaseline,
  stage6ImplementationOnHead: report.stage6ImplementationOnHead,
  cameras: report.camera.map((view) => ({ id: view.id, unclipped: view.unclipped, eye: view.clipped })),
  pipForward: report.pip.specimenForwardMaxZ,
  stripe: stripePastEdge,
  findingDigest: digest,
}, null, 2));
