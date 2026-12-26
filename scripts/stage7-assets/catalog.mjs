import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gapRegister, readReview } from "./art-sources.mjs";
import { parseCsv } from "./csv.mjs";
import { digest, repositoryFile } from "./manifest.mjs";

export const pins = JSON.parse(readFileSync(new URL("pins.json", import.meta.url)));
export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const pre = "docs/preproduction/",
  craft = pre + "asset-craft-sheets/",
  source = craft + "data/",
  bible = pre + "visual-bible-v0.3/data/",
  blue = pre + "blueprints-v0.3/";
export const livePath = pre + "stage7/asset-inventory.json";
export const freezePath = "docs/verification/m3-campaign-freeze.json";

function inspectFile(root, path, expected, optional, archive) {
  if (optional && !existsSync(join(root, path)))
    return { path, expectedSha256: expected, verified: false, availability: "reference_only" };
  return inspectBytes(path, readFileSync(repositoryFile(root, path)), expected, archive);
}

function inspectBytes(path, bytes, expected, archive) {
  const hash = digest(bytes);
  const result = {
    path,
    expectedSha256: expected,
    sha256: hash,
    bytes: bytes.length,
    availability: "local",
    verified: hash === expected,
    match: "exact",
  };
  // A Windows checkout can legitimately differ from the stored text or ZIP payload by EOL.
  if (!bytes.includes(0) && (!result.verified || archive)) {
    const lf = bytes.toString("utf8").replace(/\r\n/g, "\n");
    if (!result.verified && digest(lf) === expected) {
      result.verified = true;
      result.match = "checkout_to_lf";
    }
    if (archive) {
      const normalized = [bytes, Buffer.from(lf), Buffer.from(lf.replace(/\n/g, "\r\n"))];
      const mode = normalized.findIndex(
        (b) => b.length === archive.bytes && digest(b) === archive.sha256,
      );
      Object.assign(result, {
        packageSha256: archive.sha256,
        packageMatch: ["exact", "lf", "crlf"][mode] ?? "different",
      });
      result.verified = mode >= 0 && (!expected || result.verified);
      if (!expected) result.match = result.packageMatch;
    }
  }
  if (!result.verified) result.match = "different";
  return result;
}

// Inventory only. Keep the most recent lock last for diagnostics on unknown files.
const reviewedLocks = [
  "da419e2c2a4c28d0f0e0d34d933d3565349bef4bb15e29c7a8c1a4fc2eb3f803", // PR #3
  "c0213f023db4a928549c7b7ec1634a315dba8fd7f240119b9061e6281980fc1c", // PR #10
];
// Preserve the most recent recorded hash for each shared or integrated
// input. Renamed modules keep their old hash until an actual art review.
const integratedArt = JSON.parse(readFileSync(new URL("integrated-art.json", import.meta.url)));
export const reviewedFiles = Object.freeze({ ...pins.gameFiles, ...integratedArt });

export function inventoryLock(root, path, signedSha256) {
  const bytes = readFileSync(repositoryFile(root, path));
  const original = inspectBytes(path, bytes, signedSha256);
  let file = original;
  for (const expected of reviewedLocks) {
    if (file.verified) break;
    file = inspectBytes(path, bytes, expected);
  }
  const entry = JSON.parse(bytes).packages?.["node_modules/lucide-react"];
  return {
    ...file,
    signedSha256,
    source: original.verified
      ? "signed_game"
      : file.verified
        ? "reviewed_successor"
        : "unrecognized",
    lucide: entry ? { version: entry.version, entrySha256: digest(JSON.stringify(entry)) } : null,
  };
}

function artFiles(root) {
  const list = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)) : []);
  return [
    ...list("src/game/art")
      .filter((name) => name.endsWith(".ts") && !/\.(test|d)\.ts$/.test(name))
      .map((name) => "src/game/art/" + name),
    ...list("src/game/art/assets").map((name) => "src/game/art/assets/" + name),
  ];
}

// Informational for diagnostics. The production gate always checks all inputs.
export function artReviewPending(root = repo, reviewed = reviewedFiles) {
  const changed = Object.entries(reviewed)
    .filter(([path, hash]) =>
      path === "package-lock.json"
        ? !inventoryLock(root, path, hash).verified
        : !inspectFile(root, path, hash, true).verified,
    )
    .map(([path]) => path)
    .concat(artFiles(root).filter((path) => !Object.hasOwn(reviewed, path)));
  return changed.length
    ? `art review pending: ${changed.length} changed or new file(s), e.g. ${changed[0]}`
    : false;
}

function catalog(root, sourcesPath, checkArchives) {
  const all = Object.entries(reviewedFiles).map(([path, hash]) => {
    if (path === "package-lock.json") return inventoryLock(root, path, hash);
    const file = inspectFile(root, path, hash, false);
    return {
      ...file,
      signedSha256: pins.gameFiles[path] ?? null,
      source: file.verified ? "integrated_candidate" : "unrecognized",
    };
  });
  for (const path of artFiles(root)) {
    if (!Object.hasOwn(reviewedFiles, path)) all.push(inspectFile(root, path, null, false));
  }
  for (const [file, hash] of Object.entries(pins.required)) {
    if (!checkArchives && file.endsWith(".zip")) continue;
    // The original title shell remains a separate historical typography reference.
    const historicalTitle = file === "src/routes/__root.tsx";
    if (historicalTitle && !Object.hasOwn(integratedArt, file)) throw Error("Unpinned integrated title");
    const source = historicalTitle ? "docs/preproduction/stage7/source/title-shell-before-production.tsx.txt" : file;
    all.push(inspectFile(root, source, hash, false));
  }
  for (const [file, hash] of Object.entries(pins.references)) {
    // The approved Meadow art source is retained byte-for-byte as a document.
    // Its original route imports and executable study have been retired.
    const source = file === "docs/preproduction/specimens/meadow-pass/studio.mjs"
      ? "docs/preproduction/stage7/source/meadow-art-reference.mjs.txt" : file;
    all.push(inspectFile(root, source, hash, false));
  }
  const listed = JSON.parse(readFileSync(repositoryFile(root, craft + "package-index.json")));
  for (const [file, entry] of Object.entries(listed)) {
    all.push(inspectFile(root, craft + file, null, false, entry));
  }
  let referenceAudit = null;
  if (sourcesPath) {
    const raw = readFileSync(sourcesPath);
    if (digest(raw) !== pins.allSourcesSha256)
      throw Error("Unrecognized Stage 7 direction file index");
    const index = JSON.parse(raw);
    const results = Object.entries(index.files).map(([file, entry]) =>
      inspectFile(root, file, entry.sha256, false),
    );
    referenceAudit = {
      revision: index.revision,
      total: results.length,
      preproduction: results.filter((x) => x.path.startsWith(pre)).length,
      digest: digest(raw),
      verified: results.filter((x) => x.verified).length,
      changed: results.filter((x) => !x.verified).map((x) => x.path),
      boards: index.counts.boards,
      glyphs: index.counts.glyphs,
    };
  }
  return { provenance: all, referenceAudit };
}

function plants(levels) {
  // Decorative positions are outside the serialized freeze. Read only literal entries
  // in the pinned file. This never executes code from the checkout being inspected.
  const list = [];
  const split = levels.indexOf("const meadow: Level");
  if (split < 0) throw Error("Missing Meadow geometry");
  for (const [name, text] of [["keep", levels.slice(0, split)], ["meadow", levels.slice(split)]]) {
    for (const match of text.matchAll(
      /\{ k: "(tree|bush)", x: ([-.\d]+), y: ([-.\d]+), z: ([-.\d]+), s: ([-.\d]+) \}/g,
    )) {
      const [, kind, x, y, z, s] = match;
      list.push({ course: name, kind, position: [+x, +y, +z], scale: +s });
    }
  }
  return list;
}
export function loadInventoryInputs({
  root = repo,
  reviewPath,
  sourcesPath,
  checkArchives = true,
} = {}) {
  const load = (file) => readFileSync(repositoryFile(root, file), "utf8"),
    json = (file) => JSON.parse(load(file)),
    csv = (file) => parseCsv(load(file));
  const review = readReview(JSON.parse(readFileSync(reviewPath ?? join(root, livePath), "utf8")));
  const register = json(source + "asset-craft-register.proposed.json");
  const blueprints = ["skykeep", "meadow"].flatMap((part, i) =>
    csv(blue + "data/" + part + "-solids.csv").map((b) => ({
      ...b,
      course: i ? "meadow" : "keep",
    })),
  );
  return {
    root,
    review,
    ...catalog(root, sourcesPath, checkArchives),
    order: csv(bible + "asset-order.csv"),
    copy: csv(blue + "references/visual-bible-asset-order-v0.3.csv"),
    reproduced: csv(source + "source-order-v0.3.csv"),
    orderHash: register.sourceOrderSha256,
    entries: register.entries,
    csv: csv(source + "asset-craft-register.proposed.csv"),
    gaps: json(source + gapRegister).gaps,
    budgets: json(bible + "transfer-budgets.proposed.json"),
    profiles: json(bible + "art-profiles.proposed.json"),
    contract: load(pre + "STARSTEP-Art-Production-Contract-v0.4.md"),
    freeze: json(freezePath),
    blueprints,
    plants: plants(load("src/game/geometry.ts")),
    pip: json(pre + "pip-v0.3/data/pip-asset-order.proposed.json"),
    externalLicense: existsSync(join(root, "node_modules/lucide-react/LICENSE"))
      ? {
          path: "node_modules/lucide-react/LICENSE",
          sha256: digest(readFileSync(join(root, "node_modules/lucide-react/LICENSE"))),
        }
      : null,
  };
}
