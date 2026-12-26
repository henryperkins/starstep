// Evidence preflight only. A correct receipt cannot grant rights or release a batch.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

export const signed = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const filled = (v) =>
  typeof v === "string" &&
  v.trim() &&
  !/^(tbd|unknown|pending(?:[_ ].*)?|unverified|n\/a|todo|none|unlicensed|not[_ ]authored[_ ]yet|-)$/i.test(
    v.trim(),
  );
export function approvalDate(date) {
  return (
    typeof date === "string" &&
    /^\d{4}-\d\d-\d\d(?:T.*Z)?$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date.slice(0, 10)
  );
}
export function repositoryFile(root, path) {
  if (
    typeof path !== "string" ||
    /[\\:\p{Cc}]/u.test(path) ||
    path.split("/").some((k) => ["", ".", ".."].includes(k))
  )
    throw Error("Use a repo-relative file with forward slashes");
  const absolute = realpathSync(join(root, path)),
    rel = relative(realpathSync(root), absolute);
  if (
    !rel ||
    rel === ".." ||
    rel.startsWith(".." + sep) ||
    isAbsolute(rel) ||
    !statSync(absolute).isFile()
  )
    throw Error("Expected a regular file within the repository");
  return absolute;
}
export function checkManifest({ root, manifestPath, glbPath, pipAsset, ownerApproval, technical = false }) {
  const findings = [];
  const check = (condition, code, field, message) => {
    if (!condition)
      findings.push({ severity: "error", location: "manifest/" + field, code, message });
    return !!condition;
  };
  const evidence = {
    sources: [],
    rawBytes: null,
    networkTransferBytes: null,
    productionCertified: false,
    findings,
  };
  const seen = new Set();
  function verified(ref, field) {
    try {
      const abs = repositoryFile(root, ref?.path),
        bytes = readFileSync(abs);
      check(
        !seen.has(abs),
        "reference",
        field,
        "Each source, deliverable and evidence file must be distinct",
      );
      seen.add(abs);
      check(
        bytes.length > 0 && ref.bytes === bytes.length,
        "bytes",
        field,
        "Missing or incorrect raw byte count",
      );
      check(ref.sha256 === digest(bytes), "hash", field, "SHA-256 differs for " + ref.path);
      return { abs, bytes };
    } catch (err) {
      check(false, "reference", field, "Missing or invalid local evidence file. " + err.message);
    }
  }
  try {
    const m = JSON.parse(readFileSync(manifestPath, "utf8"));
    check(
      m.schema === "starstep-hero-import/v1" && m.id === pipAsset.id,
      "identity",
      "id",
      "Expected a Starstep hero.pip v1 import record",
    );
    check(
      m.ownership === "shared",
      "ownership",
      "ownership",
      "hero.pip belongs to shared resources",
    );
    check(
      m.required === true && m.disposition === "author" && m.status === "authored",
      "required",
      "status",
      "The production hero is required authored work",
    );
    if (!technical) {
      check(
        filled(m.approval?.by) && approvalDate(m.approval?.at),
        "approval",
        "approval",
        "Record the owner and disposition approval date",
      );
      if (ownerApproval !== undefined) {
        check(
          ownerApproval?.status === "approved" &&
            ownerApproval.disposition === "author" &&
            ownerApproval.by === m.approval?.by &&
            ownerApproval.at === m.approval?.at,
          "approval",
          "approval",
          "Receipt does not match the current hero.pip owner disposition",
        );
      }
      check(
        m.geometryRevision === signed,
        "revision",
        "geometryRevision",
        "Use the signed geometry revision",
      );
    }
    check(
      m.fallbackActive === false,
      "fallback",
      "fallbackActive",
      "Activation of the procedural fallback blocks acceptance",
    );
    check(
      m.rights?.status === "cleared" &&
        ["license", "provenance", "credit"].every((k) => filled(m.rights[k])),
      "rights",
      "rights",
      "Record license, provenance, credit and cleared status",
    );
    verified(m.rights?.record, "rights/record");
    const sources = Array.isArray(m.sources) ? m.sources : [];
    const roles = new Set(sources.map((s) => s?.for ?? s?.path));
    check(
      new Set(sources.map((s) => s?.path)).size === sources.length &&
        pipAsset.source_paths.every((path) => roles.has(path)),
      "reference",
      "sources",
      "Supply distinct model, paint and animation sources. Map alternative locations with 'for'.",
    );
    for (const [i, ref] of sources.entries())
      if (verified(ref, "sources/" + i)) evidence.sources.push(ref.path);
    const file = verified(m.runtime, "runtime");
    if (file) {
      let matches = false;
      try {
        matches = realpathSync(glbPath) === file.abs;
      } catch {
        /* Explicit mismatch reported below. */
      }
      check(
        matches && m.runtime.path === pipAsset.runtime_path,
        "reference",
        "runtime",
        "Inspected file must be the exact contracted runtime GLB",
      );
      evidence.rawBytes = file.bytes.length;
      evidence.runtimeSha256 = digest(file.bytes);
      check(
        file.bytes.length <= pipAsset.total_ceiling_decimal_kB * 1000,
        "bytes",
        "runtime",
        "Raw GLB is above 350,000 bytes",
      );
    }
    // A cold-transfer receipt is collected during qualification, after technical loading.
    if (technical) return { ...evidence, ok: findings.length === 0 };
    const transfer = m.transfer,
      bytes = transfer?.bytes;
    const valid = check(
      Number.isSafeInteger(bytes) && bytes > 0 && bytes <= pipAsset.total_ceiling_decimal_kB * 1000,
      "transfer",
      "transfer",
      "Record a cold transfer greater than zero and at most 350,000 bytes",
    );
    const record = verified(transfer?.record, "transfer/record");
    if (record) {
      let result;
      try {
        result = JSON.parse(record.bytes);
      } catch {
        /* Report an invalid measurement below. */
      }
      const matches = check(
        result &&
          result.path === pipAsset.runtime_path &&
          result.sha256 === evidence.runtimeSha256 &&
          result.network_transfer_bytes === bytes,
        "transfer",
        "transfer/record",
        "Transfer evidence does not identify this exact runtime file and byte count",
      );
      if (valid && matches) evidence.networkTransferBytes = bytes;
    }
  } catch (err) {
    check(false, "manifest", "receipt", "Could not read the import record. " + err.message);
  }
  return { ...evidence, ok: findings.length === 0 };
}
